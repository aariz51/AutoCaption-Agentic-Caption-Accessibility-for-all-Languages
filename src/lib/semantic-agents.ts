/**
 * Semantic Understanding & Fidelity — client orchestration (Layers 14-16)
 *
 * These call the server routes that run in a track PARALLEL to the main
 * transcription/translation pipeline:
 *   - comprehendVideo()          → Agent A / L14 (whole-video understanding)
 *   - verifyAndRepairCaptions()  → Agents B & C / L15 & L16 (meaning check + fix)
 *
 * Everything degrades gracefully: if a call fails, the pipeline keeps the
 * original captions and simply skips the enhancement.
 */

"use client";

import type { Caption } from "@/lib/caption-engine";

export interface GlossaryEntry {
  term: string;
  meaning: string;
  preferred?: string;
}

export interface VideoContext {
  summary: string;
  domain: string;
  sourceLanguages: string[];
  register: string;
  glossary: GlossaryEntry[];
  entities: { name: string; type: string }[];
}

/**
 * L14 — Global comprehension. Returns the video context document, or null on
 * failure (caller continues without it).
 */
export async function comprehendVideo(
  segments: Caption[],
  sourceLanguages: string[],
  signal?: AbortSignal
): Promise<VideoContext | null> {
  try {
    const res = await fetch("/api/comprehend", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        segments: segments.map((s) => ({
          start: s.start,
          end: s.end,
          text: s.text,
          lang: s.lang,
        })),
        sourceLanguages,
      }),
      signal,
    });
    if (!res.ok) {
      console.warn("[Comprehend] request failed:", res.status);
      return null;
    }
    const data = await res.json();
    return (data.context as VideoContext) || null;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    console.warn("[Comprehend] error (non-fatal):", err);
    return null;
  }
}

export interface VerifyRepairResult {
  captions: Caption[];
  repaired: number;
  checked: number;
}

/**
 * L15 + L16 — Verify each translated caption against its source using the
 * video context, and repair the ones that don't preserve meaning / aren't
 * meaningful in the target language. Timestamps are never changed.
 */
export async function verifyAndRepairCaptions(
  sourceCaptions: Caption[],
  translatedCaptions: Caption[],
  targetLanguage: string,
  context: VideoContext | null,
  signal?: AbortSignal
): Promise<VerifyRepairResult> {
  // Pair by array position (translation preserves order & count).
  const items = translatedCaptions.map((t, i) => ({
    index: i,
    source: sourceCaptions[i]?.text ?? "",
    translated: t.text,
  }));

  try {
    const res = await fetch("/api/verify-semantics", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, targetLanguage, context }),
      signal,
    });
    if (!res.ok) {
      console.warn("[VerifySemantics] request failed:", res.status);
      return { captions: translatedCaptions, repaired: 0, checked: 0 };
    }

    const data = await res.json();
    const verdicts: {
      index: number;
      ok: boolean;
      corrected?: string;
    }[] = data.verdicts || [];

    const byIndex = new Map(verdicts.map((v) => [v.index, v]));
    const captions = translatedCaptions.map((cap, i) => {
      const v = byIndex.get(i);
      if (v && v.ok === false && v.corrected && v.corrected.trim()) {
        return { ...cap, text: v.corrected.trim() };
      }
      return cap;
    });

    return {
      captions,
      repaired: data.repaired || 0,
      checked: items.length,
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    console.warn("[VerifySemantics] error (non-fatal):", err);
    return { captions: translatedCaptions, repaired: 0, checked: 0 };
  }
}

// ═══════════════════════════════════════════════════════════════════════
// Deterministic glossary fuzzy-match (stragglers like "bifasial" → "bifacial")
// ═══════════════════════════════════════════════════════════════════════

// Common Urdu/English filler words that must never be "corrected" into a term.
const FUZZY_SKIP = new Set([
  "hai", "hain", "aur", "yeh", "yah", "woh", "is", "us", "ka", "ki", "ke", "ko",
  "ne", "se", "mein", "me", "par", "kya", "hum", "aap", "main", "the", "and",
  "for", "with", "that", "this", "kar", "karo", "kiya", "gaya", "raha", "diya",
]);

/**
 * Deterministic sweep: replace a caption word that is a CLOSE misspelling of a
 * known glossary term with the correct term. Conservative — only distinctive
 * terms, high similarity, never common filler words. Handles spelling garbles
 * (e.g. "astr"→"astar", "bifasial"→"bifacial"); phonetic mishearings are left
 * to the LLM pass, which is primed with the same glossary.
 */
export function applyGlossaryFuzzyFix(
  captions: Caption[],
  context: VideoContext | null,
  targetLanguage: string
): { captions: Caption[]; fixed: number } {
  if (!context || !context.glossary || context.glossary.length === 0) {
    return { captions, fixed: 0 };
  }

  // Distinctive single-word terms AS SPOKEN (never the English "preferred"
  // rendering — we must not swap a spoken word for its English translation).
  const terms = new Set<string>();
  for (const g of context.glossary) {
    const w = (g.term || "").trim();
    if (/^[A-Za-z][A-Za-z-]{4,}$/.test(w)) terms.add(w);
  }
  if (terms.size === 0) return { captions, fixed: 0 };
  const termList = [...terms];
  const upper = targetLanguage === "roman_urdu";

  let fixed = 0;
  const out = captions.map((cap) => {
    const words = cap.text.split(/(\s+)/); // keep the whitespace tokens
    let changed = false;
    for (let i = 0; i < words.length; i++) {
      const raw = words[i];
      const bare = raw.replace(/[^A-Za-z]/g, "").toLowerCase();
      if (bare.length < 4 || FUZZY_SKIP.has(bare)) continue;

      let best: string | null = null;
      let bestR = 0;
      for (const term of termList) {
        const t = term.toLowerCase();
        if (bare === t) {
          best = null;
          break;
        } // already exactly correct
        const r = ratio(bare, t);
        if (r > bestR) {
          bestR = r;
          best = term;
        }
      }
      // High bar so we never turn a real word into a term by accident.
      if (best && bestR >= 0.78 && bestR < 1) {
        const replacement = upper ? best.toUpperCase() : best;
        words[i] = raw.replace(/[A-Za-z][A-Za-z-]*/, replacement);
        changed = true;
        fixed++;
      }
    }
    return changed ? { ...cap, text: words.join("") } : cap;
  });

  if (fixed > 0) console.log(`[GlossaryFuzzy] fixed ${fixed} straggler word(s)`);
  return { captions: out, fixed };
}

/** Levenshtein edit distance. */
function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = new Array(n + 1);
  let curr = new Array(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;
  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    [prev, curr] = [curr, prev];
  }
  return prev[n];
}

/** Similarity ratio in [0,1]. */
function ratio(a: string, b: string): number {
  const max = Math.max(a.length, b.length);
  return max === 0 ? 1 : 1 - levenshtein(a, b) / max;
}
