import { describe, expect, it } from "vitest";

import {
  buildTranslationInput,
  buildTranslationPrompt,
  containsNonLatin,
  parseTranslationResponseResult,
} from "./translation-prompts";

const liveDescribe =
  process.env.RUN_LIVE_TRANSLATION_EVAL === "1" ? describe : describe.skip;

liveDescribe("live Roman Urdu translation evaluation", () => {
  it("transliterates mixed scripts with complete stable IDs", async () => {
    const apiKey = process.env.OPENROUTER_API_KEY;
    expect(apiKey, "OPENROUTER_API_KEY is required").toBeTruthy();
    const captions = [
      { index: 11, start: 0.4, end: 1.8, text: "Today we make captions" },
      { index: 12, start: 2, end: 3.4, text: "आज हम बात करेंगे" },
      { index: 13, start: 3.7, end: 5, text: "آپ کیسے ہیں" },
      { index: 14, start: 5.2, end: 6.8, text: "بسم الله الرحمن الرحيم" },
    ];
    const response = await fetch(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
          "X-Title": "AutoCaption Accuracy Evaluation",
        },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash-lite",
          messages: [
            {
              role: "user",
              content: buildTranslationPrompt(
                buildTranslationInput(captions),
                "roman_urdu"
              ),
            },
          ],
          temperature: 0,
          max_tokens: 2048,
        }),
      }
    );

    expect(response.ok).toBe(true);
    const data = await response.json();
    const result = parseTranslationResponseResult(
      captions,
      data.choices?.[0]?.message?.content || "",
      "roman_urdu"
    );

    expect(result.complete).toBe(true);
    expect(result.invalidIds).toEqual([]);
    expect(result.captions.map(({ index, start, end }) => ({ index, start, end })))
      .toEqual(captions.map(({ index, start, end }) => ({ index, start, end })));
    for (const caption of result.captions) {
      expect(containsNonLatin(caption.text)).toBe(false);
      expect(caption.text).toBe(caption.text.toUpperCase());
    }
  }, 60_000);
});
