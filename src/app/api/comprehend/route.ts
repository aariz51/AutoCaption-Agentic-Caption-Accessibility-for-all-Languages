/**
 * POST /api/comprehend  —  Agent A / Layer 14: Global Video Comprehension
 *
 * Reads the FULL source-language transcript and produces a structured
 * "video context document": what the whole video is about, its domain, and a
 * glossary of the key/technical/ambiguous terms actually spoken WITH their
 * meaning. Downstream layers (translation + semantic verification) use this so
 * captions come out contextually correct in any target language.
 *
 * Runs in PARALLEL with translation — only small transcript text is sent, so
 * it fits comfortably within serverless body limits.
 */

import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/api-auth";

export const maxDuration = 120;

// Balanced tier: Flash is strong enough for bounded transcript context and
// much cheaper; Pro remains a fallback for hard/empty parses.
const COMPREHENSION_MODELS = ["google/gemini-2.5-flash", "google/gemini-2.5-pro"];

const MAX_TRANSCRIPT_CHARS = 14000; // keep the prompt bounded for long videos

interface Segment {
  start: number;
  end: number;
  text: string;
  lang?: string;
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
    const { segments, sourceLanguages } = body as {
      segments: Segment[];
      sourceLanguages?: string[];
    };

    if (!segments || !Array.isArray(segments) || segments.length === 0) {
      return NextResponse.json({ error: "No segments provided" }, { status: 400 });
    }

    // Build a compact transcript (truncate very long videos from the middle).
    let transcript = segments.map((s) => s.text).join(" ");
    if (transcript.length > MAX_TRANSCRIPT_CHARS) {
      const head = transcript.slice(0, Math.floor(MAX_TRANSCRIPT_CHARS * 0.6));
      const tail = transcript.slice(-Math.floor(MAX_TRANSCRIPT_CHARS * 0.4));
      transcript = `${head}\n...\n${tail}`;
    }

    const langHint =
      sourceLanguages && sourceLanguages.length
        ? `The speaker(s) use: ${sourceLanguages.join(", ")}.`
        : "";

    const prompt = `You are a meticulous video comprehension analyst. Below is the raw transcription of everything spoken in a video (it may mix multiple languages). ${langHint}

Understand the WHOLE video, then return ONLY a JSON object (no markdown, no code fences) with this exact shape:
{
  "summary": "2-4 sentences: what the video is actually about",
  "domain": "short topic/domain, e.g. 'rooftop solar PV installation'",
  "sourceLanguages": ["languages actually spoken"],
  "register": "formal | casual | technical | religious | mixed",
  "glossary": [
    { "term": "a key/technical/ambiguous/domain/religious word or phrase actually spoken", "meaning": "concise meaning in context", "preferred": "how it should be rendered/translated, or 'keep as-is' for brand/proper nouns" }
  ],
  "entities": [ { "name": "person/brand/place/product mentioned", "type": "person|brand|place|product|other" } ]
}

Rules:
- The glossary must contain the terms whose MEANING matters for correct captions (jargon, units, product names, religious/idiomatic phrases, code-switched words). 6-20 entries is typical; do not pad.
- Base everything ONLY on the transcript. Do not invent facts.
- Output valid JSON only.

TRANSCRIPT:
"""
${transcript}
"""`;

    let lastErr = "";
    for (const model of COMPREHENSION_MODELS) {
      const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "HTTP-Referer":
            process.env.NEXT_PUBLIC_SITE_URL || "https://autocaption.app",
          "X-Title": "AutoCaption Generator",
        },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: prompt }],
          temperature: 0.2,
          // Generous cap: gemini-2.5-pro is a reasoning model and can spend
          // tokens "thinking" — too small a cap truncates the JSON answer.
          max_tokens: 6000,
          response_format: { type: "json_object" },
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const c = data.choices?.[0]?.message?.content || "";
        const parsed = parseContext(c);
        // Only accept a genuinely usable result; otherwise fall through to the
        // next (faster, less over-thinking) model.
        if (parsed.summary || parsed.glossary.length > 0) {
          console.log(
            `[Comprehend] ${model}: domain="${parsed.domain}", ${parsed.glossary.length} glossary term(s)`
          );
          return NextResponse.json({ context: parsed });
        }
        console.warn(`[Comprehend] ${model} returned empty/unparseable context — trying next`);
        lastErr = "empty content";
        continue;
      }
      lastErr = await res.text();
      console.warn(`[Comprehend] ${model} → ${res.status}: ${lastErr.substring(0, 160)}`);
    }

    // All models failed to produce usable context — non-fatal for the client.
    console.warn(`[Comprehend] No usable context (${lastErr.substring(0, 120)})`);
    return NextResponse.json({
      context: {
        summary: "",
        domain: "",
        sourceLanguages: [],
        register: "mixed",
        glossary: [],
        entities: [],
      },
    });
  } catch (error) {
    console.error("[Comprehend] Error:", error);
    const message = error instanceof Error ? error.message : "Comprehension failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

interface VideoContext {
  summary: string;
  domain: string;
  sourceLanguages: string[];
  register: string;
  glossary: { term: string; meaning: string; preferred?: string }[];
  entities: { name: string; type: string }[];
}

function parseContext(raw: string): VideoContext {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) cleaned = cleaned.slice(7);
  else if (cleaned.startsWith("```")) cleaned = cleaned.slice(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.slice(0, -3);
  // Grab the outermost JSON object if the model added stray prose.
  const first = cleaned.indexOf("{");
  const last = cleaned.lastIndexOf("}");
  if (first >= 0 && last > first) cleaned = cleaned.slice(first, last + 1);

  const fallback: VideoContext = {
    summary: "",
    domain: "",
    sourceLanguages: [],
    register: "mixed",
    glossary: [],
    entities: [],
  };

  try {
    const p = JSON.parse(cleaned);
    return {
      summary: typeof p.summary === "string" ? p.summary : "",
      domain: typeof p.domain === "string" ? p.domain : "",
      sourceLanguages: Array.isArray(p.sourceLanguages) ? p.sourceLanguages.slice(0, 10) : [],
      register: typeof p.register === "string" ? p.register : "mixed",
      glossary: Array.isArray(p.glossary)
        ? p.glossary
            .filter((g: unknown) => g && typeof (g as { term?: unknown }).term === "string")
            .slice(0, 40)
            .map((g: { term: string; meaning?: string; preferred?: string }) => ({
              term: String(g.term),
              meaning: String(g.meaning || ""),
              preferred: g.preferred ? String(g.preferred) : undefined,
            }))
        : [],
      entities: Array.isArray(p.entities)
        ? p.entities
            .filter((e: unknown) => e && typeof (e as { name?: unknown }).name === "string")
            .slice(0, 40)
            .map((e: { name: string; type?: string }) => ({
              name: String(e.name),
              type: String(e.type || "other"),
            }))
        : [],
    };
  } catch {
    return fallback;
  }
}
