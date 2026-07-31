/**
 * POST /api/export/render
 *
 * TRUE server-side export protection. Renders the burned-in caption video on
 * the server (ffmpeg), gated by subscription. Because the finished MP4 is
 * produced here — not in the browser — a free user cannot obtain it via
 * devtools/console. The gate consumes a one-time credit on success.
 *
 * Flow: authorize (+consume) → download source from Supabase Storage (the user
 * uploaded it) → burn ASS subtitles with ffmpeg → upload result → return a
 * short-lived signed URL. The client never renders the paid artifact.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeExport } from "@/lib/subscription";
import { buildAss } from "@/lib/server/ass-subtitles";
import { runFfmpeg } from "@/lib/server/ffmpeg";
import type { CaptionStyleConfig } from "@/lib/caption-styles";
import { writeFile, readFile, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const runtime = "nodejs";
export const maxDuration = 300;

const BUCKET = "videos";
const MAX_CAPTIONS = 5000;

interface Caption {
  start: number;
  end: number;
  text: string;
}

export async function POST(request: NextRequest) {
  const tmpFiles: string[] = [];
  try {
    // ── Auth ────────────────────────────────────────────────────────
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json(
        { error: "Authentication required", code: "AUTH_REQUIRED" },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { storagePath, captions, width, height } = body as {
      storagePath: string;
      captions: Caption[];
      width?: number;
      height?: number;
      style?: CaptionStyleConfig;
    };

    if (!storagePath || typeof storagePath !== "string") {
      return NextResponse.json({ error: "Missing storagePath" }, { status: 400 });
    }
    // A user may only render from their OWN storage folder.
    if (!storagePath.startsWith(`${user.id}/`)) {
      return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
    }
    if (!Array.isArray(captions) || captions.length === 0) {
      return NextResponse.json({ error: "No captions" }, { status: 400 });
    }
    if (captions.length > MAX_CAPTIONS) {
      return NextResponse.json({ error: "Too many captions" }, { status: 400 });
    }

    // ── Entitlement gate (consumes a credit if applicable) ──────────
    const ent = await authorizeExport(user.id);
    if (!ent.allowed) {
      return NextResponse.json(
        { error: ent.reason, code: "UPGRADE_REQUIRED", plan: ent.plan },
        { status: 402 }
      );
    }

    const admin = createAdminClient();

    // ── Download the source video the client uploaded ───────────────
    const { data: fileData, error: dlErr } = await admin.storage
      .from(BUCKET)
      .download(storagePath);
    if (dlErr || !fileData) {
      console.error("[Render] download failed:", dlErr?.message);
      return NextResponse.json(
        { error: "Could not read source video" },
        { status: 400 }
      );
    }

    const uid = `${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const ext = (storagePath.split(".").pop() || "mp4").replace(/[^a-z0-9]/gi, "") || "mp4";
    const inPath = join(tmpdir(), `ac_in_${uid}.${ext}`);
    const assPath = join(tmpdir(), `ac_sub_${uid}.ass`);
    const outPath = join(tmpdir(), `ac_out_${uid}.mp4`);
    tmpFiles.push(inPath, assPath, outPath);

    await writeFile(inPath, Buffer.from(await fileData.arrayBuffer()));
    await writeFile(
      assPath,
      buildAss(captions, { width: width || 1280, height: height || 720, style: body.style })
    );

    // ── Burn subtitles ──────────────────────────────────────────────
    await runFfmpeg([
      "-y",
      "-i", inPath,
      "-vf", `ass=${assPath}`,
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "23",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "128k",
      "-movflags", "+faststart",
      outPath,
    ]);

    const rendered = await readFile(outPath);

    // ── Store result + return a short-lived signed URL ──────────────
    const outStoragePath = `${user.id}/exports/captioned_${uid}.mp4`;
    const { error: upErr } = await admin.storage
      .from(BUCKET)
      .upload(outStoragePath, rendered, {
        contentType: "video/mp4",
        upsert: true,
      });
    if (upErr) {
      console.error("[Render] upload failed:", upErr.message);
      return NextResponse.json({ error: "Could not store export" }, { status: 500 });
    }

    const { data: signed, error: signErr } = await admin.storage
      .from(BUCKET)
      .createSignedUrl(outStoragePath, 3600, {
        download: "captioned-video.mp4",
      });
    if (signErr || !signed?.signedUrl) {
      return NextResponse.json({ error: "Could not create download link" }, { status: 500 });
    }

    // Best-effort cleanup of the uploaded source (no longer needed).
    admin.storage.from(BUCKET).remove([storagePath]).catch(() => {});

    console.log(
      `[Render] ✓ user ${user.id}: ${(rendered.length / 1024 / 1024).toFixed(1)}MB (${ent.usesCredit ? "credit" : ent.plan})`
    );

    return NextResponse.json({ url: signed.signedUrl, plan: ent.plan });
  } catch (error) {
    console.error("[Render] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Render failed" },
      { status: 500 }
    );
  } finally {
    for (const f of tmpFiles) unlink(f).catch(() => {});
  }
}
