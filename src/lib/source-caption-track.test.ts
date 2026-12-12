import { describe, expect, it } from "vitest";

import {
  buildSourceCaptionTrack,
  mergeUnreadableAdjacentCaptions,
  removeAdjacentDuplicateCaptions,
} from "./source-caption-track";

describe("buildSourceCaptionTrack", () => {
  it("removes repeated overlap words without estimating new timestamps", () => {
    const captions = buildSourceCaptionTrack([
      [
        { text: "we", start: 22, end: 22.2, language: "eng" },
        { text: "build", start: 22.25, end: 22.55, language: "eng" },
        { text: "accurate", start: 22.6, end: 23, language: "eng" },
        { text: "captions", start: 23.05, end: 23.45, language: "eng" },
      ],
      [
        { text: "accurate", start: 22.62, end: 23.02, language: "eng" },
        { text: "captions", start: 23.07, end: 23.46, language: "eng" },
        { text: "for", start: 23.5, end: 23.68, language: "eng" },
        { text: "everyone.", start: 23.72, end: 24.2, language: "eng" },
      ],
    ]);

    expect(captions).toEqual([
      {
        index: 1,
        start: 22,
        end: 23.68,
        text: "we build accurate captions for",
        lang: "eng",
      },
      {
        index: 2,
        start: 23.72,
        end: 24.2,
        text: "everyone.",
        lang: "eng",
      },
    ]);
  });

  it("uses provider-word pauses and punctuation as caption boundaries", () => {
    const captions = buildSourceCaptionTrack([
      [
        { text: "Hello", start: 0.1, end: 0.35, language: "eng" },
        { text: "world.", start: 0.39, end: 0.72, language: "eng" },
        { text: "Aaj", start: 1.7, end: 1.95, language: "hin" },
        { text: "shuru", start: 2, end: 2.35, language: "hin" },
      ],
    ]);

    expect(captions).toEqual([
      {
        index: 1,
        start: 0.1,
        end: 0.72,
        text: "Hello world.",
        lang: "eng",
      },
      {
        index: 2,
        start: 1.7,
        end: 2.35,
        text: "Aaj shuru",
        lang: "hin",
      },
    ]);
  });

  it("bounds slow caption groups by provider-timed duration", () => {
    const captions = buildSourceCaptionTrack([
      [
        { text: "one", start: 0, end: 0.2, language: "eng" },
        { text: "two", start: 0.8, end: 1, language: "eng" },
        { text: "three", start: 1.6, end: 1.8, language: "eng" },
        { text: "four", start: 2.4, end: 2.6, language: "eng" },
        { text: "five", start: 3.2, end: 3.4, language: "eng" },
      ],
    ]);

    expect(captions).toEqual([
      {
        index: 1,
        start: 0,
        end: 2.6,
        text: "one two three four",
        lang: "eng",
      },
      {
        index: 2,
        start: 3.2,
        end: 3.4,
        text: "five",
        lang: "eng",
      },
    ]);
  });
});

describe("removeAdjacentDuplicateCaptions", () => {
  it("removes text that becomes identical only after target transformation", () => {
    expect(
      removeAdjacentDuplicateCaptions([
        {
          index: 12,
          start: 18.1,
          end: 18.4,
          text: "YEH EK 15 KILOWATT KA HAI",
        },
        {
          index: 13,
          start: 18.45,
          end: 20.1,
          text: "YEH EK 15 KILOWATT KA HAI",
        },
      ])
    ).toEqual([
      {
        index: 1,
        start: 18.45,
        end: 20.1,
        text: "YEH EK 15 KILOWATT KA HAI",
      },
    ]);
  });
});

describe("mergeUnreadableAdjacentCaptions", () => {
  it("merges a too-fast cue with the closest provider-timed neighbor", () => {
    expect(
      mergeUnreadableAdjacentCaptions([
        { index: 1, start: 55.19, end: 56.08, text: "1 FOOT MEIN." },
        {
          index: 2,
          start: 56.1,
          end: 56.4,
          text: "PHIR SE YEH WAHAN.",
        },
        { index: 3, start: 56.4, end: 56.8, text: "HAI" },
      ])
    ).toEqual([
      { index: 1, start: 55.19, end: 56.08, text: "1 FOOT MEIN." },
      {
        index: 2,
        start: 56.1,
        end: 56.8,
        text: "PHIR SE YEH WAHAN. HAI",
      },
    ]);
  });
});
