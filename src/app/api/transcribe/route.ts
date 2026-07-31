/**
 * POST /api/transcribe
 *
 * DEPRECATED on Vercel — Vercel has a hard 4.5MB body limit on serverless functions.
 * Audio files from video extraction are typically 10-30MB, which always causes 413 errors.
 *
 * Transcription now happens CLIENT-SIDE via:
 *   1. /api/config → returns the OpenRouter API key to authenticated users
 *   2. client-transcribe.ts → calls Whisper + Gemini directly from the browser
 *
 * This route is kept as a fallback for non-Vercel deployments (Docker, self-hosted)
 * where serverless body limits don't apply.
 */

import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const maxDuration = 300;

// Vercel serverless body limit is 4.5MB — most audio files exceed this.
// Return a helpful error directing to client-side transcription.
const VERCEL_BODY_LIMIT = 4.5 * 1024 * 1024;

export async function POST(request: NextRequest) {
  try {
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

    // Check content-length header before attempting to read the body
    const contentLength = parseInt(request.headers.get("content-length") || "0", 10);
    if (contentLength > VERCEL_BODY_LIMIT) {
      console.warn(
        `[Transcribe] Request body ${(contentLength / (1024 * 1024)).toFixed(1)}MB exceeds Vercel 4.5MB limit. Use client-side transcription.`
      );
      return NextResponse.json(
        {
          error: "File too large for server-side processing. Client-side transcription should be used instead.",
          code: "BODY_TOO_LARGE",
        },
        { status: 413 }
      );
    }

    const formData = await request.formData();
    const audioFile = formData.get("audio") as File | null;
    if (!audioFile) {
      return NextResponse.json(
        { error: "No audio file provided" },
        { status: 400 }
      );
    }

    const videoDurationStr = formData.get("videoDuration") as string | null;
    const videoDuration = videoDurationStr ? parseFloat(videoDurationStr) : 0;

    console.log(
      `[Transcribe] User ${user.id}: ${audioFile.name}, size: ${(audioFile.size / (1024 * 1024)).toFixed(2)} MB, video duration: ${videoDuration.toFixed(1)}s`
    );

    // For small files that fit within Vercel's limit, process server-side
    const audioBuffer = await audioFile.arrayBuffer();
    const rawBytes = Buffer.from(audioBuffer);
    const base64Full = rawBytes.toString("base64");
    const audioFormat = getAudioFormat(audioFile.name, audioFile.type);

    // Step 1: Whisper transcription
    let whisperText = "";
    try {
      const whisperResult = await callWhisper(apiKey, base64Full, audioFormat);
      whisperText = whisperResult.text;
    } catch (err) {
      console.error("[Transcribe] Whisper failed:", err);
      throw new Error("Transcription failed — could not get text from audio");
    }

    if (!whisperText.trim()) {
      return NextResponse.json({
        success: true,
        data: { captions: [], detectedLanguage: "auto", duration: videoDuration },
      });
    }

    // Step 2: Smart distribute (simplified for small files going through server)
    const captions = smartDistribute(whisperText, videoDuration);

    return NextResponse.json({
      success: true,
      data: {
        captions,
        detectedLanguage: "auto",
        duration: videoDuration,
      },
    });
  } catch (error) {
    console.error("[Transcribe] Error:", error);
    const message =
      error instanceof Error ? error.message : "Transcription failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ═══════════════════════════════════════════════════════════════════════
// WHISPER
// ═══════════════════════════════════════════════════════════════════════

async function callWhisper(
  apiKey: string,
  base64Audio: string,
  format: string
): Promise<{ text: string; language: string | null }> {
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
        model: "openai/whisper-large-v3-turbo",
        input_audio: { data: base64Audio, format },
        temperature: 0,
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Whisper ${response.status}: ${errorText.substring(0, 200)}`);
  }

  const data = await response.json();
  return { text: data.text || "", language: data.language || null };
}

// ═══════════════════════════════════════════════════════════════════════
// SMART DISTRIBUTE
// ═══════════════════════════════════════════════════════════════════════

interface ParsedCaption {
  index: number;
  start: number;
  end: number;
  text: string;
}

function smartDistribute(
  text: string,
  totalDuration: number,
  startOffset: number = 0
): ParsedCaption[] {
  if (!text.trim()) return [];

  const sentences = text
    .replace(/([.!?।。])\s+/g, "$1\n")
    .split("\n")
    .filter((s) => s.trim());

  if (sentences.length <= 1) {
    const words = text.trim().split(/\s+/);
    const wordsPerChunk = 4;
    const duration = totalDuration || 300;
    const captions: ParsedCaption[] = [];

    for (let i = 0; i < words.length; i += wordsPerChunk) {
      const chunk = words.slice(i, i + wordsPerChunk).join(" ");
      const progress = i / words.length;
      const nextProgress = Math.min(i + wordsPerChunk, words.length) / words.length;

      const speechRate = 2.5;
      const chunkDuration = chunk.split(/\s+/).length / speechRate;
      const start = startOffset + progress * duration;
      const end = Math.min(start + chunkDuration, startOffset + nextProgress * duration);

      captions.push({
        index: captions.length + 1,
        start: parseFloat(start.toFixed(2)),
        end: parseFloat(Math.max(end, start + 0.5).toFixed(2)),
        text: chunk,
      });
    }
    return captions;
  }

  const totalWords = sentences.reduce(
    (sum, s) => sum + s.split(/\s+/).length,
    0
  );
  const duration = totalDuration || 300;
  const captions: ParsedCaption[] = [];
  let currentTime = startOffset;

  for (const sentence of sentences) {
    const wordCount = sentence.split(/\s+/).length;
    const sentenceDuration = (wordCount / totalWords) * duration;

    const words = sentence.split(/\s+/);
    const maxWordsPerCaption = 6;

    for (let i = 0; i < words.length; i += maxWordsPerCaption) {
      const chunk = words.slice(i, i + maxWordsPerCaption).join(" ");
      const chunkWords = chunk.split(/\s+/).length;
      const chunkDuration = (chunkWords / wordCount) * sentenceDuration;

      captions.push({
        index: captions.length + 1,
        start: parseFloat(currentTime.toFixed(2)),
        end: parseFloat(
          Math.max(currentTime + chunkDuration, currentTime + 0.5).toFixed(2)
        ),
        text: chunk,
      });

      currentTime += chunkDuration;
    }
  }

  return captions;
}

// ═══════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════

function getAudioFormat(fileName: string, mimeType: string): string {
  const ext = fileName.split(".").pop()?.toLowerCase();
  if (ext === "wav") return "wav";
  if (ext === "mp3") return "mp3";
  if (ext === "webm") return "webm";
  if (ext === "mp4" || ext === "m4a") return "mp4";
  if (ext === "ogg" || ext === "oga") return "ogg";
  if (ext === "flac") return "flac";

  if (mimeType.includes("wav")) return "wav";
  if (mimeType.includes("mp3") || mimeType.includes("mpeg")) return "mp3";
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("mp4")) return "mp4";
  if (mimeType.includes("ogg")) return "ogg";

  return "wav";
}
