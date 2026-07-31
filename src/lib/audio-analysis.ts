/**
 * Audio Analysis — Voice Activity Detection (VAD)
 *
 * Agentic pipeline Layers 1-2.
 *
 * Given decoded mono PCM samples, builds a short-time energy envelope and
 * derives the *speech regions* of the clip (and, implicitly, the silences
 * between them). Downstream layers use this as the ground truth for:
 *   - where to cut transcription windows (only at silence),
 *   - which parts of the timeline MUST end up with captions (gap recovery).
 *
 * Pure, dependency-free, and fast enough for 10-min+ clips (a 20 ms frame
 * over 16 kHz mono is ~30k frames for 10 minutes).
 */

export interface SpeechRegion {
  /** seconds */
  start: number;
  /** seconds */
  end: number;
}

export interface AudioAnalysis {
  speechRegions: SpeechRegion[];
  duration: number;
  /** Fraction of the clip (0-1) that contains speech. */
  speechRatio: number;
  /** True when VAD produced a usable result; false → callers should fall back. */
  ok: boolean;
}

const FRAME_MS = 20; // energy frame size
// A speech region must be at least this long to count (drops clicks/noise).
const MIN_SPEECH_MS = 240;
// Silences shorter than this don't split a region (keeps sentences whole).
const MIN_SILENCE_MS = 350;
// Pad each detected region slightly so we never clip the first/last phoneme.
const REGION_PAD_MS = 120;

/**
 * Analyze mono PCM samples and return the speech regions.
 *
 * @param samples    Float32 mono PCM in [-1, 1]
 * @param sampleRate Hz
 * @param knownDuration Optional real duration (s) from the <video> element;
 *                      used when the decoded length is unreliable.
 */
export function analyzeAudio(
  samples: Float32Array,
  sampleRate: number,
  knownDuration?: number
): AudioAnalysis {
  const decodedDuration = samples.length / sampleRate;
  const duration =
    knownDuration && isFinite(knownDuration) && knownDuration > 0
      ? Math.max(knownDuration, decodedDuration * 0.98)
      : decodedDuration;

  if (!samples.length || !isFinite(decodedDuration) || decodedDuration <= 0) {
    return { speechRegions: [], duration: knownDuration || 0, speechRatio: 0, ok: false };
  }

  const frameSize = Math.max(1, Math.round((FRAME_MS / 1000) * sampleRate));
  const frameCount = Math.floor(samples.length / frameSize);
  if (frameCount < 3) {
    return { speechRegions: [], duration, speechRatio: 0, ok: false };
  }

  // ── 1. RMS energy per frame ───────────────────────────────────────────
  const energy = new Float32Array(frameCount);
  for (let f = 0; f < frameCount; f++) {
    let sum = 0;
    const base = f * frameSize;
    for (let i = 0; i < frameSize; i++) {
      const s = samples[base + i];
      sum += s * s;
    }
    energy[f] = Math.sqrt(sum / frameSize);
  }

  // ── 2. Adaptive threshold ─────────────────────────────────────────────
  // Noise floor = low percentile of energy; peak = high percentile.
  // Threshold sits a fraction of the way between them, which adapts to both
  // quiet studio audio and noisy field recordings.
  const sorted = Float32Array.from(energy).sort();
  const floor = percentile(sorted, 0.1);
  const loud = percentile(sorted, 0.95);
  const dynamicFloor = floor + (loud - floor) * 0.15;
  // Absolute guard so pure-silence frames never count as speech.
  const threshold = Math.max(dynamicFloor, 0.006);

  if (loud <= 0.008) {
    // Essentially silent / undecodable audio — let caller fall back.
    return { speechRegions: [], duration, speechRatio: 0, ok: false };
  }

  // ── 3. Frames → voiced boolean, then hysteresis-smoothed regions ──────
  const minSpeechFrames = Math.max(1, Math.round(MIN_SPEECH_MS / FRAME_MS));
  const minSilenceFrames = Math.max(1, Math.round(MIN_SILENCE_MS / FRAME_MS));

  const regions: SpeechRegion[] = [];
  let inSpeech = false;
  let regionStartFrame = 0;
  let silenceRun = 0;

  const closeRegion = (endFrame: number) => {
    const startS = (regionStartFrame * frameSize) / sampleRate;
    const endS = (endFrame * frameSize) / sampleRate;
    if (endS - startS >= MIN_SPEECH_MS / 1000) {
      regions.push({ start: startS, end: endS });
    }
  };

  for (let f = 0; f < frameCount; f++) {
    const voiced = energy[f] >= threshold;
    if (!inSpeech) {
      if (voiced) {
        inSpeech = true;
        regionStartFrame = f;
        silenceRun = 0;
      }
    } else {
      if (voiced) {
        silenceRun = 0;
      } else {
        silenceRun++;
        if (silenceRun >= minSilenceFrames) {
          closeRegion(f - silenceRun + 1);
          inSpeech = false;
          silenceRun = 0;
        }
      }
    }
  }
  if (inSpeech) closeRegion(frameCount);

  // ── 4. Drop sub-threshold blips, pad, merge & clamp ───────────────────
  const padded: SpeechRegion[] = regions
    .filter((r) => r.end - r.start >= minSpeechFrames * (FRAME_MS / 1000))
    .map((r) => ({
      start: Math.max(0, r.start - REGION_PAD_MS / 1000),
      end: Math.min(duration, r.end + REGION_PAD_MS / 1000),
    }));

  const merged = mergeRegions(padded, MIN_SILENCE_MS / 1000);

  const speechDuration = merged.reduce((sum, r) => sum + (r.end - r.start), 0);
  const speechRatio = duration > 0 ? speechDuration / duration : 0;

  // Sanity: if VAD claims almost no speech but audio was clearly loud, it
  // probably mis-thresholded (e.g. music bed) — signal fallback.
  const ok = merged.length > 0 && speechRatio > 0.02;

  return { speechRegions: merged, duration, speechRatio, ok };
}

/** Merge regions separated by less than `gap` seconds. Assumes sorted-ish input. */
export function mergeRegions(regions: SpeechRegion[], gap: number): SpeechRegion[] {
  if (regions.length === 0) return [];
  const sorted = [...regions].sort((a, b) => a.start - b.start);
  const out: SpeechRegion[] = [{ ...sorted[0] }];
  for (let i = 1; i < sorted.length; i++) {
    const last = out[out.length - 1];
    const cur = sorted[i];
    if (cur.start - last.end <= gap) {
      last.end = Math.max(last.end, cur.end);
    } else {
      out.push({ ...cur });
    }
  }
  return out;
}

/** Value at a percentile (0-1) of an already-sorted Float32Array. */
function percentile(sortedAsc: Float32Array, p: number): number {
  if (sortedAsc.length === 0) return 0;
  const idx = Math.min(
    sortedAsc.length - 1,
    Math.max(0, Math.round(p * (sortedAsc.length - 1)))
  );
  return sortedAsc[idx];
}

/**
 * Given the captions produced so far, return the speech sub-intervals that are
 * NOT yet covered by any caption (gaps longer than `minGap` seconds).
 * Used by Layer 6 (gap recovery).
 */
export function findUncoveredSpeech(
  speechRegions: SpeechRegion[],
  covered: { start: number; end: number }[],
  minGap: number
): SpeechRegion[] {
  if (speechRegions.length === 0) return [];

  const intervals = [...covered]
    .filter((c) => c.end > c.start)
    .sort((a, b) => a.start - b.start);

  const gaps: SpeechRegion[] = [];

  for (const region of speechRegions) {
    let cursor = region.start;
    for (const iv of intervals) {
      if (iv.end <= cursor) continue;
      if (iv.start >= region.end) break;
      if (iv.start > cursor) {
        // uncovered slice [cursor, iv.start) inside this speech region
        const gapEnd = Math.min(iv.start, region.end);
        if (gapEnd - cursor >= minGap) gaps.push({ start: cursor, end: gapEnd });
      }
      cursor = Math.max(cursor, iv.end);
      if (cursor >= region.end) break;
    }
    if (region.end - cursor >= minGap) {
      gaps.push({ start: cursor, end: region.end });
    }
  }

  return mergeRegions(gaps, 0.25);
}
