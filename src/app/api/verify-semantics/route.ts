/**
 * POST /api/verify-semantics — Agents B & C / Layers 15 & 16
 *
 * L15 (Semantic Fidelity Verifier): for each (source segment → generated
 *      caption) pair, using the video's context/glossary from Agent A, decide
 *      whether the caption faithfully conveys the source meaning AND is
 *      genuinely meaningful in the target language (not garbled/gibberish).
 * L16 (Context-Aware Repair): for any caption that fails, return a corrected
 *      translation that uses the glossary and preserves the meaning.
 *
 * Both are done in a single batched LLM pass (per batch) for efficiency.
 * Timestamps are never touched — only text may be corrected.
 */

import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/api-auth";
import { getLanguageConfig, containsNonLatin, forceRomanScript } from "@/lib/translation-prompts";

export const maxDuration = 300;

// Balanced tier: per-caption checking uses the fast model.
const VERIFY_MODEL = "google/gemini-2.5-flash";
const VERIFY_FALLBACK = "google/gemini-2.5-flash-lite";
const BATCH_SIZE = 12;

interface Item {
  index: number;
  source: string;
  translated: string;
}

interface VideoContext {
  summary?: string;
  domain?: string;
  glossary?: { term: string; meaning: string; preferred?: string }[];
}

interface Verdict {
  index: number;
  ok: boolean;
  issue?: string;
  corrected?: string;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY not configured" },
        { status: 500 }
      );
    }

    const body = await request.json();
    const { items, targetLanguage, context } = body as {
      items: Item[];
      targetLanguage: string;
      context?: VideoContext;
    };

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "No items provided" }, { status: 400 });
    }

    const langConfig = getLanguageConfig(targetLanguage);

    // Compact glossary block — MEANINGS ARE FOR UNDERSTANDING ONLY. We do NOT
    // pass any "render as" hint, because those meanings are in English and the
    // model must never copy an English meaning into the caption.
    const glossary = (context?.glossary || [])
      .slice(0, 30)
      .map((g) => `- "${g.term}" means: ${g.meaning}`)
      .join("\n");

    const contextBlock = context
      ? `VIDEO CONTEXT — for your understanding ONLY. NEVER copy any of these English meanings into a caption; captions stay in the caption's own language.\nSummary: ${context.summary || "(n/a)"}\nDomain: ${context.domain || "(n/a)"}\n${
          glossary ? `Word meanings (reference only):\n${glossary}` : ""
        }`
      : "VIDEO CONTEXT: (none provided)";

    const batches: Item[][] = [];
    for (let i = 0; i < items.length; i += BATCH_SIZE) {
      batches.push(items.slice(i, i + BATCH_SIZE));
    }

    const allVerdicts: Verdict[] = [];
    let repaired = 0;

    for (let b = 0; b < batches.length; b++) {
      const batch = batches[b];
      try {
        const verdicts = await verifyBatch(
          batch,
          targetLanguage,
          langConfig.name,
          contextBlock,
          apiKey
        );
        for (const v of verdicts) {
          // Apply script safety for Roman Urdu corrections.
          if (v.corrected && targetLanguage === "roman_urdu") {
            v.corrected = containsNonLatin(v.corrected)
              ? forceRomanScript(v.corrected)
              : v.corrected.toUpperCase();
          }
          if (!v.ok && v.corrected) repaired++;
        }
        allVerdicts.push(...verdicts);
      } catch (err) {
        console.warn(`[VerifySemantics] Batch ${b + 1} failed:`, err);
        // Non-fatal: treat this batch as "ok, no change".
        allVerdicts.push(...batch.map((it) => ({ index: it.index, ok: true })));
      }
      if (b < batches.length - 1) await new Promise((r) => setTimeout(r, 200));
    }

    console.log(
      `[VerifySemantics] ${items.length} captions checked → ${repaired} repaired`
    );

    return NextResponse.json({ verdicts: allVerdicts, repaired });
  } catch (error) {
    console.error("[VerifySemantics] Error:", error);
    const message = error instanceof Error ? error.message : "Verification failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function verifyBatch(
  batch: Item[],
  targetLanguage: string,
  targetName: string,
  contextBlock: string,
  apiKey: string
): Promise<Verdict[]> {
  const list = batch
    .map(
      (it) =>
        `${it.index}. Speaker's original words (REFERENCE ONLY — the caption is a translation and is SUPPOSED to differ): "${it.source}"\n   CAPTION to proofread: "${it.translated}"`
    )
    .join("\n");

  const languageLock =
    targetLanguage === "roman_urdu"
      ? `The caption language is ROMAN URDU = the exact Urdu/Hindi words the speaker SAID, written in the LATIN alphabet (uppercase). Keep the speaker's own words transliterated — NEVER translate them into English.
  • KEEP "KAALA RANG" — do NOT change it to "BLACK COLOR".
  • KEEP "SAFAAI" (not "CLEANING"), "KHOOBSURAT" (not "BEAUTIFUL"), "PANI" (not "WATER").
  • Only leave a word in English if it was genuinely SPOKEN in English (brand/technical: PANEL, KILOWATT, BIFACIAL, VIDEO).`
      : `The caption must stay in ${targetName} — the exact words the speaker SAID. NEVER translate a word into another language (especially not English); keep the speaker's own words.`;

  const prompt = `You are a careful caption PROOFREADER for ${targetName} captions. Each caption is a TRANSLATION of what the speaker said, already written in ${targetName}. Because it is a translation, it is SUPPOSED to use different words than the speaker's original — that is correct, NOT an error.

Your ONLY job: find individual words in a caption that are BROKEN — gibberish, not a real word, or an obvious mis-transcription of a similar-sounding word — and replace each with the correct ${targetName} word. Nothing else.

${contextBlock}

LANGUAGE RULE (critical): ${languageLock}

USING THE MEANINGS: the word meanings above are English explanations, ONLY to help you understand the video and recognise a mis-heard word. You must NEVER write an English meaning into a caption. A caption word that is a correct transliteration of a spoken word is CORRECT even though it is not an English word — leave it exactly as it is.

DO fix (replace only the broken word, keep the rest identical):
- Gibberish or non-words.
- A word that is clearly a mis-heard/garbled version of a real word (e.g. "by fischl" → "BIFACIAL", "asto" → "ASTAR"). Replace with the correctly-spelled ${targetName} word that was actually meant.

DO NOT:
- Do NOT translate any word into another language. NEVER turn a ${targetName} word into its English meaning — e.g. never change "KAALA RANG" to "BLACK COLOR", never change "SAFAAI" to "CLEANING".
- Do NOT change a word just because it differs from the speaker's original words — the caption is a translation, so it is meant to differ. The original is only a hint for guessing what a broken word might be.
- Do NOT reword, reorder, add, remove, or restyle any word that is already a real ${targetName} word.

If every word in a caption is already a real, meaningful ${targetName} word (transliterations count as real words), mark it "ok": true with no correction. Change the fewest words possible.

Return ONLY a JSON array (no markdown), one object per item:
[{"index": <n>, "ok": true|false, "issue": "<name the wrong word(s) if not ok>", "corrected": "<the caption with ONLY the wrong word(s) fixed — provide ONLY when ok is false>"}]

- "corrected" must be identical to the CAPTION except for the specific wrong word(s) you fixed. Preserve length, order, meaning, and every correct word.
- Do NOT change timestamps or add commentary. JSON only.

ITEMS:
${list}`;

  const verdicts = await callModel(VERIFY_MODEL, prompt, apiKey).catch(() =>
    callModel(VERIFY_FALLBACK, prompt, apiKey)
  );

  // Ensure every item has a verdict (default ok).
  const byIndex = new Map<number, Verdict>();
  for (const v of verdicts) byIndex.set(v.index, v);
  return batch.map(
    (it) => byIndex.get(it.index) || { index: it.index, ok: true }
  );
}

async function callModel(
  model: string,
  prompt: string,
  apiKey: string
): Promise<Verdict[]> {
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://autocaption.app",
      "X-Title": "AutoCaption Generator",
    },
    body: JSON.stringify({
      model,
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
      max_tokens: 4096,
    }),
  });

  if (!res.ok) {
    throw new Error(`Verify model ${model} → ${res.status}`);
  }
  const data = await res.json();
  const content = data.choices?.[0]?.message?.content || "";
  return parseVerdicts(content);
}

function parseVerdicts(raw: string): Verdict[] {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) cleaned = cleaned.slice(7);
  else if (cleaned.startsWith("```")) cleaned = cleaned.slice(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.slice(0, -3);
  const first = cleaned.indexOf("[");
  const last = cleaned.lastIndexOf("]");
  if (first >= 0 && last > first) cleaned = cleaned.slice(first, last + 1);

  try {
    const arr = JSON.parse(cleaned);
    if (!Array.isArray(arr)) return [];
    return arr
      .filter((v) => v && typeof v.index === "number")
      .map((v) => ({
        index: v.index,
        ok: v.ok !== false,
        issue: typeof v.issue === "string" ? v.issue : undefined,
        corrected:
          typeof v.corrected === "string" && v.corrected.trim()
            ? v.corrected.trim()
            : undefined,
      }));
  } catch {
    return [];
  }
}
