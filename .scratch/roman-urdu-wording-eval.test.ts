/**
 * Live wording evidence for issue 03: a mixed five-language source track
 * transformed into Roman Urdu. Prints the real model wording so a human can
 * judge it, instead of only asserting structure.
 *
 * Run: set -a; . ./.env; set +a; RUN_LIVE_TRANSLATION_EVAL=1 \
 *      npx vitest run .scratch/roman-urdu-wording-eval
 */
import { describe, expect, it } from "vitest";

import {
  buildTranslationInput,
  buildTranslationPrompt,
  containsNonLatin,
  parseTranslationResponseResult,
} from "../src/lib/translation-prompts";

const liveDescribe =
  process.env.RUN_LIVE_TRANSLATION_EVAL === "1" ? describe : describe.skip;

const captions = [
  { index: 1, start: 0.1, end: 1.76, text: "Assalamu alaikum, this is a demo" },
  { index: 2, start: 2.0, end: 3.4, text: "आज हम कैप्शन के बारे में बात करेंगे" },
  { index: 3, start: 3.7, end: 5.0, text: "آپ کیسے ہیں اور کیا حال ہے" },
  { index: 4, start: 5.2, end: 6.8, text: "بسم الله الرحمن الرحيم" },
  { index: 5, start: 7.0, end: 8.6, text: "Das ist sehr wichtig für uns" },
  {
    index: 6,
    start: 8.9,
    end: 10.4,
    text: "The bifacial girder weighs 200 kilograms",
  },
  { index: 7, start: 10.6, end: 12.2, text: "Subscribe to my YouTube channel" },
];

liveDescribe("live Roman Urdu wording evidence", () => {
  it("converts Hindi, English, German, Arabic, and Urdu into readable Roman Urdu", async () => {
    const apiKey = process.env.OPENROUTER_API_KEY;
    expect(apiKey, "OPENROUTER_API_KEY is required").toBeTruthy();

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
          model: process.env.EVAL_MODEL || "google/gemini-2.5-flash",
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
          max_tokens: 4096,
        }),
      }
    );

    expect(response.ok, `HTTP ${response.status}`).toBe(true);
    const data = await response.json();
    const result = parseTranslationResponseResult(
      captions,
      data.choices?.[0]?.message?.content || "",
      "roman_urdu"
    );

    console.log(
      `\ncomplete=${result.complete} invalidIds=[${result.invalidIds.join(", ")}]\n`
    );
    for (const caption of result.captions) {
      const source = captions.find((item) => item.index === caption.index)!;
      const timing =
        source.start === caption.start && source.end === caption.end
          ? "OK"
          : "DRIFT";
      console.log(`#${caption.index} [${caption.start}-${caption.end}] timing=${timing}`);
      console.log(`   SRC: ${source.text}`);
      console.log(`   OUT: ${caption.text}\n`);
    }

    expect(result.complete).toBe(true);
    expect(result.invalidIds).toEqual([]);
    for (const caption of result.captions) {
      expect(containsNonLatin(caption.text)).toBe(false);
    }
    expect(
      result.captions.map(({ index, start, end }) => ({ index, start, end }))
    ).toEqual(captions.map(({ index, start, end }) => ({ index, start, end })));
  }, 90_000);
});
