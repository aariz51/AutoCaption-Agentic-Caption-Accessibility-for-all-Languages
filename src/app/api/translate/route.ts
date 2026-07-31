/**
 * POST /api/translate
 *
 * Accepts caption segments + target language → translates using AI via OpenRouter.
 * Timestamps are NEVER modified — only text is translated.
 */

import { NextRequest, NextResponse } from "next/server";
import { getRequestUser } from "@/lib/api-auth";
import {
  buildTranslationPrompt,
  parseTranslationResponse,
  containsNonLatin,
  forceRomanScript,
  getLanguageConfig,
} from "@/lib/translation-prompts";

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

      try {
        const translated = await translateBatchWithRetry(
          batches[i],
          targetLanguage
        );
        translatedCaptions.push(...translated);
      } catch (error) {
        console.error(`[Translate] Batch ${i + 1} failed:`, error);
        const safeFallback = batches[i].map((c) => ({
          ...c,
          text:
            targetLanguage === "roman_urdu"
              ? forceRomanScript(c.text)
              : c.text,
        }));
        translatedCaptions.push(...safeFallback);
      }

      if (i < batches.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 300));
      }
    }

    // Roman Urdu safety
    let finalCaptions: CaptionInput[];
    if (targetLanguage === "roman_urdu") {
      finalCaptions = translatedCaptions.map((c) => ({
        ...c,
        text: containsNonLatin(c.text)
          ? forceRomanScript(c.text)
          : c.text.toUpperCase(),
      }));
    } else {
      finalCaptions = translatedCaptions;
    }

    console.log(
      `[Translate] Done: ${finalCaptions.length} captions → ${langConfig.name}`
    );

    return NextResponse.json({
      success: true,
      data: { captions: finalCaptions },
    });
  } catch (error) {
    console.error("[Translate] Error:", error);
    const message =
      error instanceof Error ? error.message : "Translation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// ─── Translation via OpenRouter ─────────────────────────────────────

async function translateBatchWithRetry(
  captions: CaptionInput[],
  targetLanguage: string,
  retries = 2
): Promise<CaptionInput[]> {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      const result = await translateBatch(captions, targetLanguage);
      if (result.length !== captions.length) {
        if (attempt < retries) continue;
      }
      if (targetLanguage === "roman_urdu") {
        const hasNonLatin = result.some((c) => containsNonLatin(c.text));
        if (hasNonLatin && attempt < retries) continue;
      }
      return result;
    } catch (error) {
      console.error(`[Translate] Attempt ${attempt} failed:`, error);
      if (attempt === retries) throw error;
    }
  }
  throw new Error("All retries failed");
}

async function translateBatch(
  captions: CaptionInput[],
  targetLanguage: string
): Promise<CaptionInput[]> {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) throw new Error("OPENROUTER_API_KEY not configured");

  const langConfig = getLanguageConfig(targetLanguage);

  const inputText = captions
    .map(
      (cap, idx) =>
        `${idx + 1}. [${cap.start.toFixed(2)}s - ${cap.end.toFixed(2)}s] ${cap.text}`
    )
    .join("\n");

  const prompt = buildTranslationPrompt(inputText, targetLanguage);

  // Use OpenRouter to access Gemini Flash for translation
  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://autocaption.app",
      "X-Title": "AutoCaption Generator",
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash-lite",
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[Translate] OpenRouter error:", errorText);

    // Fallback to GPT-4o-mini via OpenRouter
    console.log("[Translate] Falling back to GPT-4o-mini...");
    return await translateBatchFallback(captions, targetLanguage, apiKey);
  }

  const data = await response.json();
  const responseText = data.choices?.[0]?.message?.content || "";

  return parseTranslationResponse(captions, responseText, targetLanguage);
}

async function translateBatchFallback(
  captions: CaptionInput[],
  targetLanguage: string,
  apiKey: string
): Promise<CaptionInput[]> {
  const langConfig = getLanguageConfig(targetLanguage);

  const inputText = captions
    .map(
      (cap, idx) =>
        `${idx + 1}. [${cap.start.toFixed(2)}s - ${cap.end.toFixed(2)}s] ${cap.text}`
    )
    .join("\n");

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": process.env.NEXT_PUBLIC_SITE_URL || "https://autocaption.app",
      "X-Title": "AutoCaption Generator",
    },
    body: JSON.stringify({
      model: "openai/gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: buildTranslationPrompt("", targetLanguage),
        },
        {
          role: "user",
          content: `Translate ALL of the following to ${langConfig.name}:\n\n${inputText}`,
        },
      ],
      temperature: 0,
      max_tokens: 4096,
    }),
  });

  if (!response.ok) {
    throw new Error(`Fallback translation also failed: ${response.status}`);
  }

  const data = await response.json();
  const responseText = data.choices?.[0]?.message?.content || "";

  return parseTranslationResponse(captions, responseText, targetLanguage);
}
