/**
 * POST /api/export
 *
 * Server-side export gating. Checks subscription status before
 * generating and returning SRT/VTT files.
 *
 * This prevents client-side bypass — the download functions are
 * removed from the client. Only this route can produce export files.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { authorizeExport } from "@/lib/subscription";

interface Caption {
  index: number;
  start: number;
  end: number;
  text: string;
}

export async function POST(request: NextRequest) {
  try {
    // Auth check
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
    const { captions, format } = body as {
      captions: Caption[];
      format: "srt" | "vtt" | "text";
    };

    if (!captions || !Array.isArray(captions) || captions.length === 0) {
      return NextResponse.json(
        { error: "No captions provided" },
        { status: 400 }
      );
    }

    if (!["srt", "vtt", "text"].includes(format)) {
      return NextResponse.json(
        { error: "Invalid format. Use srt, vtt, or text." },
        { status: 400 }
      );
    }

    // ── Entitlement gate (authorize + consume a credit if needed) ───
    const exportCheck = await authorizeExport(user.id);

    if (!exportCheck.allowed) {
      return NextResponse.json(
        {
          error: exportCheck.reason,
          code: "UPGRADE_REQUIRED",
          plan: exportCheck.plan,
        },
        { status: 402 }
      );
    }

    // ── Generate export content ─────────────────────────────────────
    let content: string;
    let mimeType: string;
    let filename: string;

    switch (format) {
      case "srt":
        content = generateSRT(captions);
        mimeType = "text/plain";
        filename = "captions.srt";
        break;
      case "vtt":
        content = generateVTT(captions);
        mimeType = "text/vtt";
        filename = "captions.vtt";
        break;
      case "text":
        content = captions.map((c) => c.text).join("\n");
        mimeType = "text/plain";
        filename = "captions.txt";
        break;
      default:
        content = "";
        mimeType = "text/plain";
        filename = "captions.txt";
    }

    // Credit (if any) was already consumed atomically by authorizeExport.

    // ── Return file ─────────────────────────────────────────────────
    return new NextResponse(content, {
      headers: {
        "Content-Type": mimeType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "X-Plan": exportCheck.plan,
      },
    });
  } catch (error) {
    console.error("[Export API] Error:", error);
    return NextResponse.json(
      { error: "Export failed" },
      { status: 500 }
    );
  }
}

// ── SRT/VTT generation (server-side only) ─────────────────────────────

function formatTimeSRT(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad3(ms)}`;
}

function formatTimeVTT(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.round((seconds % 1) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad3(ms)}`;
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

function pad3(n: number): string {
  return n.toString().padStart(3, "0");
}

function generateSRT(captions: Caption[]): string {
  return captions
    .map(
      (c, i) =>
        `${i + 1}\n${formatTimeSRT(c.start)} --> ${formatTimeSRT(c.end)}\n${c.text}\n`
    )
    .join("\n");
}

function generateVTT(captions: Caption[]): string {
  const lines = captions.map(
    (c) => `${formatTimeVTT(c.start)} --> ${formatTimeVTT(c.end)}\n${c.text}\n`
  );
  return `WEBVTT\n\n${lines.join("\n")}`;
}
