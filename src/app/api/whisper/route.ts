/**
 * POST /api/whisper
 *
 * Server-side proxy for OpenRouter Whisper API.
 *
 * STRATEGY for exact timestamps:
 *   1. Try verbose_json first (returns segments with timestamps)
 *   2. If segments not returned, try word-level timestamps
 *   3. Log raw response for debugging
 *
 * The client sends small chunks (~10s each) for better timestamp accuracy
 * even when only plain text is returned.
 */

import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/api-auth";

export const maxDuration = 120;

interface WhisperSegment {
  id?: number;
  start: number;
  end: number;
  text: string;
  language?: string;
}

export async function POST(request: NextRequest) {
  try {
    // Auth check (cookie session OR Bearer token for the mobile app)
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
    const { audio, format, startTime = 0 } = body as {
      audio: string;
      format: string;
      startTime?: number;
    };

    if (!audio) {
      return NextResponse.json(
        { error: "No audio data provided" },
        { status: 400 }
      );
    }

    console.log(
      `[Whisper] Chunk at ${startTime.toFixed(1)}s: ${(audio.length / (1024 * 1024)).toFixed(2)}MB base64`
    );

    // ── Call Whisper with verbose_json + word-level timestamps ────────
    // Cost-conscious default: turbo is fast and strong for short caption
    // windows; full large-v3 remains the quality fallback if turbo fails.
    const WHISPER_MODELS = [
      "openai/whisper-large-v3-turbo",
      "openai/whisper-large-v3",
    ];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    let data: any = null;
    let lastErr = "";
    let usedModel = "";
    for (const model of WHISPER_MODELS) {
      const response = await fetch(
        "https://openrouter.ai/api/v1/audio/transcriptions",
        {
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
            input_audio: { data: audio, format: format || "wav" },
            response_format: "verbose_json",
            timestamp_granularities: ["word", "segment"],
            temperature: 0,
          }),
        }
      );

      if (response.ok) {
        data = await response.json();
        usedModel = model;
        break;
      }

      lastErr = await response.text();
      console.warn(
        `[Whisper] ${model} → ${response.status}: ${lastErr.substring(0, 200)}`
      );
    }

    if (!data) {
      console.error(`[Whisper] All models failed. Last: ${lastErr.substring(0, 300)}`);
      return NextResponse.json(
        { error: `Whisper failed: ${lastErr.substring(0, 120) || "all models errored"}` },
        { status: 502 }
      );
    }
    console.log(`[Whisper] Model used: ${usedModel}`);

    // Log raw response keys for debugging
    console.log(
      `[Whisper] Response keys: ${Object.keys(data).join(", ")}, ` +
        `segments: ${data.segments?.length ?? "none"}, ` +
        `words: ${data.words?.length ?? "none"}, ` +
        `lang: ${data.language || "?"}`
    );

    // ── Try word-level timestamps first (most accurate) ──────────────
    if (data.words && Array.isArray(data.words) && data.words.length > 0) {
      const wordSegments = wordsToSegments(data.words, startTime);
      console.log(
        `[Whisper] Using WORD timestamps: ${data.words.length} words → ${wordSegments.length} segments`
      );
      return NextResponse.json({
        text: data.text || "",
        segments: wordSegments,
        language: data.language || "unknown",
        startTime,
        hasSegments: true,
        timestampSource: "word",
      });
    }

    // ── Try segment-level timestamps ─────────────────────────────────
    if (data.segments && Array.isArray(data.segments) && data.segments.length > 0) {
      const offsetSegments = data.segments.map((seg: WhisperSegment) => ({
        id: seg.id,
        start: parseFloat((seg.start + startTime).toFixed(2)),
        end: parseFloat((seg.end + startTime).toFixed(2)),
        text: (seg.text || "").trim(),
        language: seg.language || data.language,
      }));

      console.log(
        `[Whisper] Using SEGMENT timestamps: ${offsetSegments.length} segments`
      );
      return NextResponse.json({
        text: data.text || "",
        segments: offsetSegments,
        language: data.language || "unknown",
        startTime,
        hasSegments: true,
        timestampSource: "segment",
      });
    }

    // ── Fallback: plain text only ────────────────────────────────────
    console.log(
      `[Whisper] No timestamps available, text: "${(data.text || "").substring(0, 60)}..."`
    );

    return NextResponse.json({
      text: data.text || "",
      segments: [],
      language: data.language || "unknown",
      startTime,
      hasSegments: false,
      timestampSource: "none",
    });
  } catch (error) {
    console.error("[Whisper] Error:", error);
    const message =
      error instanceof Error ? error.message : "Whisper proxy failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

/**
 * Convert word-level timestamps to 5-word caption segments.
 * Words from Whisper: [{word: "hello", start: 0.1, end: 0.5}, ...]
 */
function wordsToSegments(
  words: { word: string; start: number; end: number }[],
  chunkStartTime: number
): WhisperSegment[] {
  const segments: WhisperSegment[] = [];
  const maxWordsPerSeg = 5;

  for (let i = 0; i < words.length; i += maxWordsPerSeg) {
    const group = words.slice(i, i + maxWordsPerSeg);
    const text = group.map((w) => w.word).join(" ").trim();
    if (!text) continue;

    segments.push({
      start: parseFloat((group[0].start + chunkStartTime).toFixed(2)),
      end: parseFloat((group[group.length - 1].end + chunkStartTime).toFixed(2)),
      text,
    });
  }

  return segments;
}
