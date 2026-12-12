export const REALTIME_PLAYBACK_RATE = 1;

type PlaybackRateMedia = {
  playbackRate: number;
  defaultPlaybackRate: number;
};

type MediaClock = {
  currentTime: number;
};

type PresentedFrame = {
  mediaTime: number;
};

export function enforceRealtimePlayback(media: PlaybackRateMedia): void {
  if (media.defaultPlaybackRate !== REALTIME_PLAYBACK_RATE) {
    media.defaultPlaybackRate = REALTIME_PLAYBACK_RATE;
  }
  if (media.playbackRate !== REALTIME_PLAYBACK_RATE) {
    media.playbackRate = REALTIME_PLAYBACK_RATE;
  }
}

export function readPresentedMediaTime(
  media: MediaClock,
  frame?: PresentedFrame
): number {
  const time = frame?.mediaTime;
  return Number.isFinite(time) && time !== undefined && time >= 0
    ? time
    : media.currentTime;
}

export function canUploadVideoUnmodified(
  fileSize: number,
  maximumSize: number
): boolean {
  return fileSize >= 0 && fileSize <= maximumSize;
}
