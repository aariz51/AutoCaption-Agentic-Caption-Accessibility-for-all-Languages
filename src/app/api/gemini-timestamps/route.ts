/**
 * POST /api/gemini-timestamps
 *
 * Server-side proxy for OpenRouter Gemini API (timestamp alignment).
 * Accepts a single audio chunk as base64 + text hint in JSON,
 * forwards to OpenRouter Gemini, and returns aligned caption segments.
 *
 * Why proxy? OpenRouter returns 403 when called directly from the browser.
 * Each chunk is kept under 2.5MB raw (~3.3MB base64) to fit within
 * Vercel's 4.5MB serverless body limit.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 120;

interface CaptionSegment {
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
    const { audio, format, textHint, startTime, endTime } = body as {
      audio: string;
      format: string;
      textHint: string;
      startTime: number;
      endTime: number;
    };

    if (!audio || !textHint) {
      return NextResponse.json(
        { error: "Missing audio or textHint" },
        { status: 400 }
      );
    }

    console.log(
      `[Gemini Proxy] User ${user.id}: ${(audio.length / (1024 * 1024)).toFixed(1)}MB base64, ${startTime.toFixed(0)}-${endTime.toFixed(0)}s`
    );

    const prompt = `You are a precise audio-to-timestamp alignment engine.

I will give you an audio clip and the text that was spoken in it.
Your job is to return the EXACT timestamps when each phrase is spoken.

AUDIO CLIP: plays from ${startTime.toFixed(1)}s to ${endTime.toFixed(1)}s of the original video.

TEXT SPOKEN IN THIS CLIP:
"""
${textHint}
"""

RULES:
1. Return ONLY valid JSON — no markdown, no code fences, no explanation
2. Split the text into short phrases (2-6 words each, as natural speech segments)
3. Timestamps MUST be relative to the ORIGINAL video (starting from ${startTime.toFixed(1)}s)
4. Timestamps MUST match EXACTLY when the words are spoken in the audio
5. If there's silence between phrases, leave gaps in timestamps
6. Each segment's "end" must be >= "start" + 0.3

Return this exact JSON format:
{"segments":[{"start":${startTime.toFixed(1)},"end":${(startTime + 1.5).toFixed(1)},"text":"first spoken phrase"},{"start":${(startTime + 1.8).toFixed(1)},"end":${(startTime + 3.0).toFixed(1)},"text":"second phrase"}]}`;

    // Forward to OpenRouter Gemini
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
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
          model: "google/gemini-2.5-flash-lite",
          messages: [
            {
              role: "user",
              content: [
                { type: "text", text: prompt },
                {
                  type: "input_audio",
                  input_audio: { data: audio, format: format || "wav" },
                },
              ],
            },
          ],
          temperature: 0,
          max_tokens: 16384,
        }),
      }
    );

    if (!response.ok) {
      const errText = await response.text();
      console.error(
        `[Gemini Proxy] OpenRouter error ${response.status}:`,
        errText.substring(0, 300)
      );
      return NextResponse.json(
        { error: `Gemini timestamp alignment failed (${response.status})` },
        { status: 502 }
      );
    }

    const data = await response.json();
    const responseText = data.choices?.[0]?.message?.content || "";

    // Parse Gemini's response into caption segments
    const captions = parseGeminiSegments(responseText, startTime, endTime);

    return NextResponse.json({ captions });
  } catch (error) {
    console.error("[Gemini Proxy] Error:", error);
    const message =
      error instanceof Error ? error.message : "Gemini proxy failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function parseGeminiSegments(
  text: string,
  chunkStart: number,
  chunkEnd: number
): CaptionSegment[] {
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) cleaned = cleaned.slice(7);
  else if (cleaned.startsWith("```")) cleaned = cleaned.slice(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.slice(0, -3);
  cleaned = cleaned.trim();

  const parsed = JSON.parse(cleaned);
  const segments = parsed.segments || parsed;

  if (!Array.isArray(segments)) {
    throw new Error("No segments array in response");
  }

  const captions: CaptionSegment[] = [];
  for (const seg of segments) {
    const segText = (seg.text || "").trim();
    if (!segText) continue;

    let start =
      typeof seg.start === "number" ? seg.start : parseFloat(seg.start);
    let end = typeof seg.end === "number" ? seg.end : parseFloat(seg.end);

    if (isNaN(start)) start = chunkStart;
    if (isNaN(end)) end = start + 2;

    start = Math.max(start, chunkStart);
    end = Math.min(end, chunkEnd);
    end = Math.max(end, start + 0.3);

    captions.push({
      index: captions.length + 1,
      start: parseFloat(start.toFixed(2)),
      end: parseFloat(end.toFixed(2)),
      text: segText,
    });
  }

  return captions;
}
