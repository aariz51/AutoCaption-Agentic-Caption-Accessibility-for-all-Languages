import { describe, expect, it } from "vitest";

import {
  canUploadVideoUnmodified,
  enforceRealtimePlayback,
  readPresentedMediaTime,
} from "./media-sync";

describe("media synchronization", () => {
  it("restores accelerated media to real-time playback", () => {
    const media = { playbackRate: 16, defaultPlaybackRate: 16 };

    enforceRealtimePlayback(media);

    expect(media).toEqual({ playbackRate: 1, defaultPlaybackRate: 1 });
  });

  it("uses the timestamp of the frame actually presented by the video", () => {
    expect(readPresentedMediaTime({ currentTime: 18.9 }, { mediaTime: 18.25 })).toBe(
      18.25
    );
  });

  it("falls back to currentTime when frame metadata is unavailable", () => {
    expect(readPresentedMediaTime({ currentTime: 18.9 })).toBe(18.9);
  });

  it("uploads a source within the storage limit without re-recording it", () => {
    const fiftyMb = 50 * 1024 * 1024;

    expect(canUploadVideoUnmodified(17 * 1024 * 1024, fiftyMb)).toBe(true);
    expect(canUploadVideoUnmodified(fiftyMb + 1, fiftyMb)).toBe(false);
  });
});
