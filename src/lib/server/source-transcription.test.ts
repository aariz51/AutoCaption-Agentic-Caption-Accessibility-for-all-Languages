import { describe, expect, it, vi } from "vitest";

import { transcribeSourceAudio } from "./source-transcription";

describe("transcribeSourceAudio", () => {
  it("preserves mixed-language source words and provider timestamps", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        language_code: "hin",
        language_probability: 0.91,
        text: "आज we arbeiten مرحبا",
        words: [
          { text: "आज", start: 0.2, end: 0.55, type: "word" },
          { text: "we", start: 0.61, end: 0.78, type: "word" },
          { text: "arbeiten", start: 0.82, end: 1.31, type: "word" },
          { text: "مرحبا", start: 1.42, end: 1.9, type: "word" },
        ],
      })
    );

    const result = await transcribeSourceAudio(
      {
        audio: "UklGRg==",
        format: "wav",
        startTime: 10,
        elevenLabsApiKey: "scribe-key",
      },
      { fetcher }
    );

    expect(result.provider).toBe("elevenlabs/scribe-v2");
    expect(result.language).toBe("hin");
    expect(result.words).toEqual([
      { text: "आज", start: 10.2, end: 10.55, language: "hin" },
      { text: "we", start: 10.61, end: 10.78, language: "hin" },
      { text: "arbeiten", start: 10.82, end: 11.31, language: "hin" },
      { text: "مرحبا", start: 11.42, end: 11.9, language: "hin" },
    ]);
    expect(result.segments).toEqual([
      {
        start: 10.2,
        end: 11.9,
        text: "आज we arbeiten مرحبا",
        language: "hin",
      },
    ]);
  });

  it("uses one timestamped OpenRouter source transcript when Scribe is unavailable", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        text: "Yeh solar structure hai",
        language: "ur",
        words: [
          { word: "Yeh", start: 0.12, end: 0.31 },
          { word: "solar", start: 0.34, end: 0.69 },
          { word: "structure", start: 0.72, end: 1.2 },
          { word: "hai", start: 1.23, end: 1.45 },
        ],
      })
    );

    const result = await transcribeSourceAudio(
      {
        audio: "UklGRg==",
        format: "wav",
        startTime: 20,
        openRouterApiKey: "openrouter-key",
        siteUrl: "https://autocaption.app",
      },
      { fetcher }
    );

    expect(result.provider).toBe("openrouter/whisper-large-v3");
    expect(result.words.map((word) => word.text)).toEqual([
      "Yeh",
      "solar",
      "structure",
      "hai",
    ]);
    expect(result.segments).toEqual([
      {
        start: 20.12,
        end: 21.45,
        text: "Yeh solar structure hai",
        language: "ur",
      },
    ]);
  });

  it("falls back from Scribe failure only to another timestamped source provider", async () => {
    const fetcher = vi.fn(async (url: string | URL | Request) => {
      if (String(url).includes("elevenlabs")) {
        return Response.json({ detail: "temporarily unavailable" }, { status: 503 });
      }
      return Response.json({
        text: "Aaj hum captions banayenge",
        language: "hi",
        words: [
          { word: "Aaj", start: 0.1, end: 0.31 },
          { word: "hum", start: 0.34, end: 0.55 },
          { word: "captions", start: 0.59, end: 1.01 },
          { word: "banayenge", start: 1.05, end: 1.5 },
        ],
      });
    });

    const result = await transcribeSourceAudio(
      {
        audio: "UklGRg==",
        format: "wav",
        elevenLabsApiKey: "scribe-key",
        openRouterApiKey: "openrouter-key",
      },
      { fetcher }
    );

    expect(result.provider).toBe("openrouter/whisper-large-v3");
    expect(result.segments[0]).toEqual({
      start: 0.1,
      end: 1.5,
      text: "Aaj hum captions banayenge",
      language: "hi",
    });
  });

  it("groups timed words at sentence and pause boundaries", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        language_code: "eng",
        text: "Hello world. Aaj hum shuru karte hain.",
        words: [
          { text: "Hello", start: 0.1, end: 0.35, type: "word" },
          { text: "world.", start: 0.39, end: 0.72, type: "word" },
          { text: "Aaj", start: 1.7, end: 1.95, type: "word" },
          { text: "hum", start: 2, end: 2.2, type: "word" },
          { text: "shuru", start: 2.24, end: 2.52, type: "word" },
          { text: "karte", start: 2.56, end: 2.82, type: "word" },
          { text: "hain.", start: 2.86, end: 3.15, type: "word" },
        ],
      })
    );

    const result = await transcribeSourceAudio(
      {
        audio: "UklGRg==",
        format: "wav",
        elevenLabsApiKey: "scribe-key",
      },
      { fetcher }
    );

    expect(result.segments).toEqual([
      {
        start: 0.1,
        end: 0.72,
        text: "Hello world.",
        language: "eng",
      },
      {
        start: 1.7,
        end: 3.15,
        text: "Aaj hum shuru karte hain.",
        language: "eng",
      },
    ]);
  });
});
