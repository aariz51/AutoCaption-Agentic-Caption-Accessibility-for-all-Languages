import { describe, expect, it } from "vitest";

import {
  buildTranslationInput,
  parseTranslationResponse,
  parseTranslationResponseResult,
} from "./translation-prompts";

describe("buildTranslationInput", () => {
  it("sends stable IDs and text without exposing timestamps to the model", () => {
    const input = buildTranslationInput([
      { index: 42, start: 1.25, end: 2.5, text: "hello" },
    ]);

    expect(JSON.parse(input)).toEqual([{ id: 42, text: "hello" }]);
    expect(input).not.toContain("1.25");
    expect(input).not.toContain("2.5");
  });
});

describe("parseTranslationResponse", () => {
  it("maps structured translations by stable caption ID without changing timing", () => {
    const source = [
      { index: 7, start: 1.25, end: 2.5, text: "hello" },
      { index: 8, start: 3, end: 4.75, text: "world" },
    ];
    const response = JSON.stringify([
      { id: 8, text: "دنیا" },
      { id: 7, text: "ہیلو" },
    ]);

    expect(parseTranslationResponse(source, response, "urdu")).toEqual([
      { index: 7, start: 1.25, end: 2.5, text: "ہیلو" },
      { index: 8, start: 3, end: 4.75, text: "دنیا" },
    ]);
  });

  it("falls back per caption when a structured response duplicates an ID", () => {
    const source = [
      { index: 7, start: 1.25, end: 2.5, text: "hello" },
      { index: 8, start: 3, end: 4.75, text: "world" },
    ];
    const response = JSON.stringify([
      { id: 7, text: "ہیلو" },
      { id: 7, text: "سلام" },
      { id: 8, text: "دنیا" },
    ]);

    expect(parseTranslationResponse(source, response, "urdu")).toEqual([
      { index: 7, start: 1.25, end: 2.5, text: "hello" },
      { index: 8, start: 3, end: 4.75, text: "دنیا" },
    ]);
  });

  it("does not erase valid Roman Urdu when the model returns Urdu script", () => {
    const source = [
      {
        index: 1,
        start: 0.5,
        end: 2.25,
        text: "Aaj hum captions banayenge",
      },
    ];
    const response = JSON.stringify([
      { id: 1, text: "آج ہم کیپشن بنائیں گے" },
    ]);

    expect(parseTranslationResponse(source, response, "roman_urdu")).toEqual([
      {
        index: 1,
        start: 0.5,
        end: 2.25,
        text: "AAJ HUM CAPTIONS BANAYENGE",
      },
    ]);
  });

  it("marks missing or duplicate structured IDs as incomplete", () => {
    const source = [
      { index: 7, start: 1.25, end: 2.5, text: "hello" },
      { index: 8, start: 3, end: 4.75, text: "world" },
    ];
    const response = JSON.stringify([
      { id: 7, text: "ہیلو" },
      { id: 7, text: "سلام" },
    ]);

    const parsed = parseTranslationResponseResult(source, response, "urdu");

    expect(parsed.complete).toBe(false);
    expect(parsed.invalidIds).toEqual([7, 8]);
  });

  it("marks non-Latin Roman Urdu output as incomplete for provider fallback", () => {
    const source = [
      { index: 1, start: 0.5, end: 2.25, text: "Today we make captions" },
    ];
    const response = JSON.stringify([
      { id: 1, text: "آج ہم کیپشن بنائیں گے" },
    ]);

    const parsed = parseTranslationResponseResult(
      source,
      response,
      "roman_urdu"
    );

    expect(parsed.complete).toBe(false);
    expect(parsed.invalidIds).toEqual([1]);
  });

  it("marks English-only Roman Urdu output as incomplete", () => {
    const source = [
      { index: 1, start: 0.5, end: 2.25, text: "This is very important" },
    ];
    const response = JSON.stringify([
      { id: 1, text: "THIS IS VERY IMPORTANT" },
    ]);

    const parsed = parseTranslationResponseResult(
      source,
      response,
      "roman_urdu"
    );

    expect(parsed.complete).toBe(false);
    expect(parsed.invalidIds).toEqual([1]);
  });

  it("rejects a target phrase that expands far beyond its source cue", () => {
    const source = [
      { index: 1, start: 40.87, end: 41.17, text: "quality" },
    ];
    const response = JSON.stringify([
      { id: 1, text: "QUALITY KO YAQEENI BANANA HOGA" },
    ]);

    const parsed = parseTranslationResponseResult(
      source,
      response,
      "roman_urdu"
    );

    expect(parsed.complete).toBe(false);
    expect(parsed.invalidIds).toEqual([1]);
  });

  it("rejects a target phrase that omits most source words", () => {
    const source = [
      {
        index: 1,
        start: 67.88,
        end: 70.16,
        text: "look at the quality of every thing",
      },
    ];
    const response = JSON.stringify([{ id: 1, text: "DEKHO" }]);

    const parsed = parseTranslationResponseResult(
      source,
      response,
      "roman_urdu"
    );

    expect(parsed.complete).toBe(false);
    expect(parsed.invalidIds).toEqual([1]);
  });
});
