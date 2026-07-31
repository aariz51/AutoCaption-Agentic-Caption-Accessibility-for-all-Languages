/**
 * Server-only ffmpeg helpers.
 *
 * Uses the bundled `ffmpeg-static` binary (portable across Vercel / Docker /
 * local) and falls back to a system `ffmpeg` on PATH. NEVER import client-side.
 */

import ffmpegStatic from "ffmpeg-static";
import { spawn } from "node:child_process";

export function getFfmpegPath(): string {
  const p = ffmpegStatic as unknown as string | null;
  return p || "ffmpeg";
}

/**
 * Run ffmpeg with the given args. Resolves on exit code 0, rejects otherwise
 * (with the tail of stderr for diagnostics).
 */
export function runFfmpeg(args: string[], timeoutMs = 280_000): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn(getFfmpegPath(), args, { stdio: ["ignore", "ignore", "pipe"] });

    let stderr = "";
    proc.stderr.on("data", (d) => {
      stderr += d.toString();
      if (stderr.length > 16_000) stderr = stderr.slice(-16_000);
    });

    const timer = setTimeout(() => {
      proc.kill("SIGKILL");
      reject(new Error("ffmpeg timed out"));
    }, timeoutMs);

    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });

    proc.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited ${code}: ${stderr.slice(-600)}`));
    });
  });
}
