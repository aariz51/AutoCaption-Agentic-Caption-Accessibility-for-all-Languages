/**
 * POST /api/translate
 *
 * Accepts caption segments + target language → translates using AI via OpenRouter.
 * Timestamps are NEVER modified — only text is translated.
 */

import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/api-auth";
import { getLanguageConfig } from "@/lib/translation-prompts";
import { translateCaptionTrack } from "@/lib/server/caption-translation";

export const maxDuration = 300;

const BATCH_SIZE = 10;

interface CaptionInput {
  index: number;
  start: number;
  end: number;
  text: string;
}

export async function POST(request: NextRequest) {
  try {
    // Auth check
    const user = await getRequestUser(request);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { captions, targetLanguage } = body as {
      captions: CaptionInput[];
      targetLanguage: string;
    };

    if (!captions || !Array.isArray(captions) || captions.length === 0) {
      return NextResponse.json(
        { error: "No captions provided" },
        { status: 400 }
      );
    }

    if (!targetLanguage) {
      return NextResponse.json(
        { error: "No target language specified" },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OPENROUTER_API_KEY not configured" },
        { status: 500 }
      );
    }

    const langConfig = getLanguageConfig(targetLanguage);
    console.log(
      `[Translate] User ${user.id}: ${captions.length} captions → ${langConfig.name}`
    );

    // Process in batches
    const batches: CaptionInput[][] = [];
    for (let i = 0; i < captions.length; i += BATCH_SIZE) {
      batches.push(captions.slice(i, i + BATCH_SIZE));
    }

    const translatedCaptions: CaptionInput[] = [];

    for (let i = 0; i < batches.length; i++) {
      console.log(`[Translate] Batch ${i + 1}/${batches.length}...`);

      const translated = await translateCaptionTrack({
        captions: batches[i],
        targetLanguage,
        apiKey,
        siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
      });
      translatedCaptions.push(...translated);

      if (i < batches.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }

    console.log(
      `[Translate] Done: ${translatedCaptions.length} captions → ${langConfig.name}`
    );

    return NextResponse.json({
      success: true,
      data: { captions: translatedCaptions },
    });
  } catch (error) {
    console.error("[Translate] Error:", error);
    const message =
      error instanceof Error ? error.message : "Translation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
