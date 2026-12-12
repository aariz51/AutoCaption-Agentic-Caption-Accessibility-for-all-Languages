/**
 * POST /api/whisper
 *
 * Authenticated server proxy for source-first transcription. One provider owns
 * both the spoken words and their timestamps for each audio window.
 */

import { NextRequest, NextResponse } from "next/server";

import { getRequestUser } from "@/lib/api-auth";
import { transcribeSourceAudio } from "@/lib/server/source-transcription";

export const maxDuration = 120;

interface WhisperRequestBody {
  audio?: string;
  format?: string;
  startTime?: number;
}

export async function POST(request: NextRequest) {
  try {
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const elevenLabsApiKey = process.env.ELEVENLABS_API_KEY;
    const openRouterApiKey = process.env.OPENROUTER_API_KEY;
    if (!elevenLabsApiKey && !openRouterApiKey) {
      return NextResponse.json(
        { error: "No timed transcription provider is configured" },
        { status: 500 }
      );
    }

    const body = (await request.json()) as WhisperRequestBody;
    if (!body.audio || typeof body.audio !== "string") {
      return NextResponse.json(
        { error: "No audio data provided" },
        { status: 400 }
      );
    }

    const startTime =
      typeof body.startTime === "number" && Number.isFinite(body.startTime)
        ? Math.max(0, body.startTime)
        : 0;
    const result = await transcribeSourceAudio({
      audio: body.audio,
      format: body.format || "wav",
      startTime,
      elevenLabsApiKey,
      openRouterApiKey,
      siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    });

    console.log(
      `[Whisper] ${startTime.toFixed(1)}s: ${result.segments.length} segments, ` +
        `provider=${result.provider}, timing=word`
    );

    return NextResponse.json({
      ...result,
      startTime,
      hasSegments: result.segments.length > 0,
      timestampSource: "word",
    });
  } catch (error) {
    console.error("[Whisper] Error:", error);
    const message =
      error instanceof Error ? error.message : "Whisper proxy failed";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
