/**
 * GET /api/cron/cleanup-storage
 *
 * Daily storage janitor. Deletes every video in the Supabase "videos" bucket
 * that is OLDER than 24 hours, plus the matching project rows — so only the
 * last 24 hours of videos/captions are retained. Solves Supabase storage
 * filling up.
 *
 * Auth: requires `Authorization: Bearer ${CRON_SECRET}`. On Vercel this header
 * is injected automatically for scheduled cron runs (see vercel.json). For
 * other hosts (Docker/self-managed), schedule a daily curl with the same
 * header — see docs/STORAGE_CLEANUP.md.
 */

import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 300;

const BUCKET = "videos";
const RETENTION_MS = 24 * 60 * 60 * 1000; // 24 hours
const LIST_PAGE = 1000;
const DELETE_BATCH = 100;

interface StoredFile {
  path: string;
  createdAt: number | null;
}

export async function POST(request: NextRequest) {
  return handle(request);
}
export async function GET(request: NextRequest) {
  return handle(request);
}

async function handle(request: NextRequest) {
  // ── Authorize ─────────────────────────────────────────────────────
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET not configured" },
      { status: 500 }
    );
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const cutoff = Date.now() - RETENTION_MS;
  const cutoffIso = new Date(cutoff).toISOString();

  try {
    const admin = createAdminClient();

    // ── 1. Walk the bucket and collect files older than 24h ─────────
    const allFiles: StoredFile[] = [];
    await walk(admin, "", allFiles);

    const stale = allFiles.filter(
      (f) => f.createdAt !== null && f.createdAt < cutoff
    );

    // ── 2. Delete stale files in batches ────────────────────────────
    let deletedFiles = 0;
    for (let i = 0; i < stale.length; i += DELETE_BATCH) {
      const batch = stale.slice(i, i + DELETE_BATCH).map((f) => f.path);
      const { error } = await admin.storage.from(BUCKET).remove(batch);
      if (error) {
        console.error("[Cleanup] remove batch failed:", error.message);
      } else {
        deletedFiles += batch.length;
      }
    }

    // ── 3. Delete project rows older than 24h (keeps DB in sync) ────
    let deletedProjects = 0;
    const { data: delRows, error: projErr } = await admin
      .from("projects")
      .delete()
      .lt("created_at", cutoffIso)
      .select("id");
    if (projErr) {
      console.error("[Cleanup] project delete failed:", projErr.message);
    } else {
      deletedProjects = delRows?.length ?? 0;
    }

    const summary = {
      ok: true,
      scannedFiles: allFiles.length,
      deletedFiles,
      deletedProjects,
      retainedFiles: allFiles.length - deletedFiles,
      cutoff: cutoffIso,
    };
    console.log(
      `[Cleanup] ✓ deleted ${deletedFiles}/${allFiles.length} file(s) + ${deletedProjects} project row(s) older than ${cutoffIso}`
    );
    return NextResponse.json(summary);
  } catch (error) {
    console.error("[Cleanup] Error:", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Cleanup failed" },
      { status: 500 }
    );
  }
}

/**
 * Recursively list every file under `prefix` in the bucket. Supabase list() is
 * non-recursive and returns folders as entries with `id === null`.
 */
async function walk(
  admin: ReturnType<typeof createAdminClient>,
  prefix: string,
  out: StoredFile[]
): Promise<void> {
  let offset = 0;
  // Paginate this folder.
  for (;;) {
    const { data, error } = await admin.storage.from(BUCKET).list(prefix, {
      limit: LIST_PAGE,
      offset,
      sortBy: { column: "name", order: "asc" },
    });
    if (error) {
      console.error(`[Cleanup] list "${prefix}" failed:`, error.message);
      return;
    }
    if (!data || data.length === 0) break;

    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      // Folders have a null id and no metadata → recurse.
      const isFolder =
        (item as { id: string | null }).id === null && !item.metadata;
      if (isFolder) {
        await walk(admin, path, out);
      } else {
        const createdRaw = item.created_at || item.updated_at || null;
        out.push({
          path,
          createdAt: createdRaw ? new Date(createdRaw).getTime() : null,
        });
      }
    }

    if (data.length < LIST_PAGE) break;
    offset += LIST_PAGE;
  }
}
