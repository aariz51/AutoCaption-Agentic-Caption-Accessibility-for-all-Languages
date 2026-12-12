import { describe, expect, it, vi } from "vitest";

import { translateCaptionTrack } from "./caption-translation";

describe("translateCaptionTrack", () => {
  it("falls back for the whole batch when the primary provider fails", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({ error: "model unavailable" }, { status: 503 })
      )
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { id: 1, text: "AAJ HUM SHURU KARENGE" },
                ]),
              },
            },
          ],
        })
      );

    const result = await translateCaptionTrack(
      {
        captions: [
          { index: 1, start: 0.2, end: 1.1, text: "आज we begin" },
        ],
        targetLanguage: "roman_urdu",
        apiKey: "openrouter-key",
      },
      { fetcher }
    );

    expect(result[0]).toEqual({
      index: 1,
      start: 0.2,
      end: 1.1,
      text: "AAJ HUM SHURU KARENGE",
    });
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("repairs only invalid IDs and preserves the complete source timeline", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { id: 1, text: "AAJ HUM SHURU KARENGE" },
                  { id: 2, text: "ہم ویڈیو بنائیں گے" },
                  { id: 3, text: "YEH BOHAT ACHA HAI" },
                ]),
              },
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { id: 2, text: "HUM VIDEO BANAYENGE" },
                ]),
              },
            },
          ],
        })
      );

    const source = [
      { index: 1, start: 0.2, end: 1.1, text: "आज we begin" },
      { index: 2, start: 1.4, end: 2.8, text: "Wir machen الفيديو" },
      { index: 3, start: 3.1, end: 4.25, text: "This is بہت اچھا" },
    ];

    const result = await translateCaptionTrack(
      {
        captions: source,
        targetLanguage: "roman_urdu",
        apiKey: "openrouter-key",
      },
      { fetcher }
    );

    expect(result).toEqual([
      { index: 1, start: 0.2, end: 1.1, text: "AAJ HUM SHURU KARENGE" },
      { index: 2, start: 1.4, end: 2.8, text: "HUM VIDEO BANAYENGE" },
      { index: 3, start: 3.1, end: 4.25, text: "YEH BOHAT ACHA HAI" },
    ]);

    expect(fetcher).toHaveBeenCalledTimes(2);
    const repairBody = JSON.parse(
      String((fetcher.mock.calls[1][1] as RequestInit).body)
    );
    expect(repairBody.messages[0].content).toContain(
      JSON.stringify([{ id: 2, text: "Wir machen الفيديو" }])
    );
    expect(repairBody.messages[0].content).not.toContain('"id":1');
    expect(repairBody.messages[0].content).not.toContain('"id":3');
  });

  it("uses a final isolated provider only for IDs still invalid after repair", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { id: 1, text: "AAJ HUM SHURU KARENGE" },
                  { id: 2, text: "THIS IS VERY IMPORTANT" },
                ]),
              },
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { id: 2, text: "THIS IS STILL IMPORTANT" },
                ]),
              },
            },
          ],
        })
      )
      .mockResolvedValueOnce(
        Response.json({
          choices: [
            {
              message: {
                content: JSON.stringify([
                  { id: 2, text: "YEH BOHAT ZAROORI HAI" },
                ]),
              },
            },
          ],
        })
      );

    const result = await translateCaptionTrack(
      {
        captions: [
          { index: 1, start: 0.2, end: 1.1, text: "आज we begin" },
          { index: 2, start: 1.2, end: 2.2, text: "This is important" },
        ],
        targetLanguage: "roman_urdu",
        apiKey: "openrouter-key",
      },
      { fetcher }
    );

    expect(result.map((caption) => caption.text)).toEqual([
      "AAJ HUM SHURU KARENGE",
      "YEH BOHAT ZAROORI HAI",
    ]);
    expect(fetcher).toHaveBeenCalledTimes(3);
  });
});
