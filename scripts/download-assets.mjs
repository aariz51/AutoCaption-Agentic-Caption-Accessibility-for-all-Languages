import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");

const tasks = [
  // Favicons & SEO
  { url: "https://captions.ai/mrkt-static/favicon.svg", out: "seo/favicon.svg" },
  { url: "https://captions.ai/mrkt-static/apple-touch-icon.png", out: "seo/apple-touch-icon.png" },
  { url: "https://captions.ai/mrkt-static/captions-og-image.png", out: "seo/captions-og-image.png" },

  // Hero gradient background
  { url: "https://captions.ai/_astro/hero-gradient-desktop.CA58DqC1.jpeg", out: "images/hero-gradient-desktop.jpeg" },

  // Feature card illustrations
  { url: "https://captions.ai/mrkt-static/start-1-light.png", out: "images/start-1-light.png" },
  { url: "https://captions.ai/mrkt-static/start-2-light.png", out: "images/start-2-light.png" },
  { url: "https://captions.ai/mrkt-static/start-3-light.png", out: "images/start-3-light.png" },

  // Style thumbnails (20)
  { url: "https://captions-cdn.xyz/ai-edit/video_style_thumbnail/internal_uploads/0806be9e-d0b3-4c0f-8308-263e461fe9f8.png", out: "images/styles/prism-pro.png" },
  { url: "https://captions-cdn.xyz/ai-edit/paper_ii_thumbnail.jpeg", out: "images/styles/paper-ii.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/prime_thumbnail.jpeg", out: "images/styles/prime.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/elevate_thumbnail.png", out: "images/styles/elevate.png" },
  { url: "https://captions-cdn.xyz/ai-edit/impact_2_thumbnail.png", out: "images/styles/impact-ii.png" },
  { url: "https://captions-cdn.xyz/ai-edit/sketch_thumbnail.jpg", out: "images/styles/sketch.jpg" },
  { url: "https://captions-cdn.xyz/ai-edit/align_thumbnail_1.png", out: "images/styles/align.png" },
  { url: "https://captions-cdn.xyz/ai-edit/volt_thumbnail.png", out: "images/styles/volt.png" },
  { url: "https://captions-cdn.xyz/ai-edit/ember_thumbnail.png", out: "images/styles/ember.png" },
  { url: "https://captions-cdn.xyz/ai-edit/rebel_thumbnail.JPG", out: "images/styles/rebel.jpg" },
  { url: "https://captions-cdn.xyz/ai-edit/lumen_thumbnail.JPG", out: "images/styles/lumen.jpg" },
  { url: "https://captions-cdn.xyz/ai-edit/thumbnails/d0f119e5-751e-48c7-ab6b-afb8dfe5278c.jpeg", out: "images/styles/magazine.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/film_thumbnail.JPG", out: "images/styles/film.jpg" },
  { url: "https://captions-cdn.xyz/ai-edit/ignite_thumbnail.jpeg", out: "images/styles/ignite.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/clarity_thumbnail.jpeg", out: "images/styles/clarity.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/growth-thumbnail.jpeg", out: "images/styles/growth.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/recess-thumbnail.jpeg", out: "images/styles/recess.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/cinematic_2_thumbnail.png", out: "images/styles/cinematic-ii.png" },
  { url: "https://captions-cdn.xyz/ai-edit/thumbnails/f7d07989-7dc9-42a1-8e90-8f083fc85e67.jpeg", out: "images/styles/pulse.jpeg" },
  { url: "https://captions-cdn.xyz/ai-edit/neon_thumbnail.jpeg", out: "images/styles/neon.jpeg" },

  // Style preview MP4s (first 5 have confirmed sources; we download only those)
  { url: "https://captions-cdn.xyz/ai-edit/video_style_preview/internal_uploads/19113c09-5772-443c-884a-fbe4fd08741a-optimized.mp4", out: "videos/styles/prism-pro.mp4" },
  { url: "https://captions-cdn.xyz/ai-edit/ai_edit_preview_paper_ii-optimized.mp4", out: "videos/styles/paper-ii.mp4" },
  { url: "https://captions-cdn.xyz/ai-edit/ai_edit_preview_prime-optimized.mp4", out: "videos/styles/prime.mp4" },
  { url: "https://captions-cdn.xyz/ai-edit/ai_edit_preview_elevate-optimized.mp4", out: "videos/styles/elevate.mp4" },
  { url: "https://captions-cdn.xyz/ai-edit/ai_edit_preview_impact_2-optimized.mp4", out: "videos/styles/impact-ii.mp4" },
];

async function download(url, outRel) {
  const outPath = path.join(PUBLIC, outRel);
  await fs.mkdir(path.dirname(outPath), { recursive: true });
  try {
    const res = await fetch(url, { redirect: "follow" });
    if (!res.ok) {
      console.warn(`[skip ${res.status}] ${url}`);
      return false;
    }
    const buf = Buffer.from(await res.arrayBuffer());
    await fs.writeFile(outPath, buf);
    console.log(`[ok ${(buf.length / 1024).toFixed(0)}kb] ${outRel}`);
    return true;
  } catch (err) {
    console.warn(`[err] ${url} — ${err.message}`);
    return false;
  }
}

async function main() {
  const concurrency = 4;
  let i = 0;
  let ok = 0;
  async function worker() {
    while (i < tasks.length) {
      const t = tasks[i++];
      if (await download(t.url, t.out)) ok++;
    }
  }
  await Promise.all(Array.from({ length: concurrency }, worker));
  console.log(`\n${ok}/${tasks.length} downloaded.`);
}

main();
