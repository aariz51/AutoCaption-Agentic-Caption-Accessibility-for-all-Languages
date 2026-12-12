import { afterEach, describe, expect, it, vi } from "vitest";

import { clientTranscribe } from "./client-transcribe";

describe("clientTranscribe", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("removes repeated words created by overlapping transcription windows", async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body)) as { startTime: number };

      if (request.startTime < 1) {
        return Response.json({
          text: "we build accurate captions",
          language: "english",
          hasSegments: true,
          words: [
            { text: "we", start: 22, end: 22.2 },
            { text: "build", start: 22.25, end: 22.55 },
            { text: "accurate", start: 22.6, end: 23 },
            { text: "captions", start: 23.05, end: 23.6 },
          ],
          segments: [
            {
              start: 22,
              end: 23.6,
              text: "we build accurate captions",
            },
          ],
        });
      }

      return Response.json({
        text: "accurate captions for everyone",
        language: "english",
        hasSegments: true,
        words: [
          { text: "accurate", start: 23.2, end: 23.45 },
          { text: "captions", start: 23.46, end: 23.7 },
          { text: "for", start: 23.75, end: 23.95 },
          { text: "everyone", start: 24, end: 24.6 },
        ],
        segments: [
          {
            start: 23.2,
            end: 24.6,
            text: "accurate captions for everyone",
          },
        ],
      });
    });
    vi.stubGlobal("fetch", fetcher);

    const result = await clientTranscribe(createSilentWav(30), 30, []);

    expect(result.captions.map((caption) => caption.text).join(" ")).toBe(
      "we build accurate captions for everyone"
    );
  });

  it("recovers a missed short speech region", async () => {
    let requestCount = 0;
    const fetcher = vi.fn(async () => {
      requestCount += 1;
      if (requestCount === 1) {
        return Response.json({
          text: "later speech",
          language: "english",
          hasSegments: true,
          words: [
            { text: "later", start: 4, end: 4.5 },
            { text: "speech", start: 4.55, end: 5.2 },
          ],
          segments: [{ start: 4, end: 5.2, text: "later speech" }],
        });
      }

      return Response.json({
        text: "short phrase",
        language: "english",
        hasSegments: true,
        words: [
          { text: "short", start: 1, end: 1.35 },
          { text: "phrase", start: 1.4, end: 1.8 },
        ],
        segments: [{ start: 1, end: 1.8, text: "short phrase" }],
      });
    });
    vi.stubGlobal("fetch", fetcher);

    const result = await clientTranscribe(createSilentWav(8), 8, [
      { start: 1, end: 1.8 },
      { start: 4, end: 5.2 },
    ]);

    expect(fetcher).toHaveBeenCalledTimes(2);
    expect(result.captions.map((caption) => caption.text).join(" ")).toBe(
      "short phrase later speech"
    );
    expect(result.coverage).toBe(1);
  });

  it("keeps the final caption inside the media duration", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        text: "final word",
        language: "english",
        hasSegments: true,
        words: [
          { text: "final", start: 7.9, end: 8.15 },
          { text: "word", start: 8.2, end: 8.5 },
        ],
        segments: [{ start: 7.9, end: 8.5, text: "final word" }],
      })
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await clientTranscribe(createSilentWav(8), 8, []);

    expect(result.captions).toEqual([
      {
        index: 1,
        start: 7.9,
        end: 8,
        text: "final word",
        lang: "english",
      },
    ]);
  });

  it("does not retry a non-transient authentication failure", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({ error: "Unauthorized" }, { status: 401 })
    );
    vi.stubGlobal("fetch", fetcher);

    await expect(clientTranscribe(createSilentWav(8), 8, [])).rejects.toThrow(
      "Transcription failed"
    );

    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it("rejects untimed plain text instead of spreading it across recovery windows", async () => {
    let requestCount = 0;
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      requestCount += 1;
      const request = JSON.parse(String(init?.body)) as { startTime: number };

      if (requestCount <= 4) {
        return Response.json({
          text: "stale",
          language: "english",
          hasSegments: true,
          words: [
            {
              text: "stale",
              start: request.startTime,
              end: Math.min(request.startTime + 24, 90),
            },
          ],
          segments: [
            {
              start: request.startTime,
              end: Math.min(request.startTime + 24, 90),
              text: "stale",
            },
          ],
        });
      }

      return Response.json({
        text: `recovered speech ${Math.round(request.startTime * 10)} continues with complete accurate words now`,
        language: "english",
        hasSegments: false,
        words: [],
        segments: [],
      });
    });
    vi.stubGlobal("fetch", fetcher);

    await expect(
      clientTranscribe(createSilentWav(90), 90, [{ start: 0, end: 90 }])
    ).rejects.toThrow("Could not reliably caption");
    expect(fetcher.mock.calls.length).toBeGreaterThan(4);
  });

  it("preserves identical words spoken at separate times", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        text: "yes yes",
        language: "english",
        hasSegments: true,
        words: [
          { text: "yes", start: 1, end: 1.6 },
          { text: "yes", start: 5, end: 5.6 },
        ],
        segments: [
          { start: 1, end: 1.6, text: "yes" },
          { start: 5, end: 5.6, text: "yes" },
        ],
      })
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await clientTranscribe(createSilentWav(8), 8, []);

    expect(result.captions).toEqual([
      { index: 1, start: 1, end: 1.6, text: "yes", lang: "english" },
      { index: 2, start: 5, end: 5.6, text: "yes", lang: "english" },
    ]);
  });

  it("removes an immediately repeated provider phrase artifact", async () => {
    const repeatedWords = ["yeh", "15", "kilowatt", "ka", "hai"];
    const fetcher = vi.fn(async () =>
      Response.json({
        language: "urdu",
        provider: "openrouter/whisper-large-v3",
        words: [
          ...repeatedWords.map((text, index) => ({
            text,
            start: 1 + index * 0.2,
            end: 1.15 + index * 0.2,
          })),
          ...repeatedWords.map((text, index) => ({
            text,
            start: 2.05 + index * 0.2,
            end: 2.2 + index * 0.2,
          })),
        ],
      })
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await clientTranscribe(createSilentWav(8), 8, []);

    expect(result.captions.map((caption) => caption.text)).toEqual([
      "yeh 15 kilowatt ka hai",
    ]);
  });

  it("fails explicitly when a material speech gap remains after recovery", async () => {
    const fetcher = vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body)) as { startTime: number };
      return Response.json({
        text: "stale",
        language: "english",
        hasSegments: true,
        words: [
          {
            text: "stale",
            start: request.startTime,
            end: request.startTime + 24,
          },
        ],
        segments: [
          {
            start: request.startTime,
            end: request.startTime + 24,
            text: "stale",
          },
        ],
      });
    });
    vi.stubGlobal("fetch", fetcher);

    await expect(
      clientTranscribe(createSilentWav(30), 30, [{ start: 0, end: 30 }])
    ).rejects.toThrow("Could not reliably caption");
    expect(fetcher.mock.calls.length).toBeGreaterThan(2);
  });

  it("keeps provider word timing when building a caption", async () => {
    const fetcher = vi.fn(async () =>
      Response.json({
        text: "complete accurate phrase",
        language: "english",
        hasSegments: true,
        words: [
          { text: "complete", start: 1, end: 1.5 },
          { text: "accurate", start: 1.55, end: 2 },
          { text: "phrase", start: 2.05, end: 2.6 },
        ],
        segments: [
          { start: 1, end: 2.6, text: "complete accurate phrase" },
        ],
      })
    );
    vi.stubGlobal("fetch", fetcher);

    const result = await clientTranscribe(createSilentWav(8), 8, []);

    expect(result.captions).toEqual([
      {
        index: 1,
        start: 1,
        end: 2.6,
        text: "complete accurate phrase",
        lang: "english",
      },
    ]);
  });
});

function createSilentWav(durationSeconds: number): Blob {
  const sampleRate = 100;
  const bytesPerSecond = sampleRate * 2;
  const dataSize = durationSeconds * bytesPerSecond;
  const bytes = new Uint8Array(44 + dataSize);
  const view = new DataView(bytes.buffer);

  writeAscii(bytes, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeAscii(bytes, 8, "WAVE");
  writeAscii(bytes, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, bytesPerSecond, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeAscii(bytes, 36, "data");
  view.setUint32(40, dataSize, true);

  return new Blob([bytes], { type: "audio/wav" });
}

function writeAscii(bytes: Uint8Array, offset: number, value: string) {
  for (let index = 0; index < value.length; index += 1) {
    bytes[offset + index] = value.charCodeAt(index);
  }
}
