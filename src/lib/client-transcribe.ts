/**
 * Client-Side Transcription Orchestrator (Server-Proxied Whisper)
 *
 * Source-first flow (see docs/SOURCE_FIRST_CAPTION_PIPELINE.md): plan
 * silence-aligned windows, request timed source words, merge overlapping word
 * sequences, group readable captions, then verify speech coverage.
 */

"use client";

import type {
  Caption,
  LanguageSpan,
  TranscriptionResult,
} from "@/lib/caption-engine";
import {
  findUncoveredSpeech,
  mergeRegions,
  type SpeechRegion,
} from "@/lib/audio-analysis";
import {
  buildSourceCaptionTrack,
  type SourceTrackWord,
} from "@/lib/source-caption-track";

// ── Tunables ───────────────────────────────────────────────────────────
const TARGET_WINDOW_S = 24; // preferred transcription window length
const MAX_WINDOW_S = 30; // hard cap (keeps base64 well under Vercel 4.5MB)
const MIN_WINDOW_S = 6; // avoid tiny windows
const WINDOW_OVERLAP_S = 0.8; // overlap between windows → no boundary loss
const PARALLEL_CHUNKS = 3;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1500;
const MIN_CAPTION_S = 0.4;
// Gap recovery
const GAP_MIN_S = 0.55; // recover short phrases while ignoring VAD transients
const GAP_PAD_S = 0.4; // padding around a recovered clip
const RECOVERY_WINDOW_S = 8;
const RECOVERY_OVERLAP_S = 0.4;
const RECOVERY_PASSES = 2;
const MAX_UNRESOLVED_SPEECH_GAP_S = 3;

type ProgressFn = (stage: string, progress: number, message: string) => void;

interface Window {
  startTime: number;
  endTime: number;
  index: number;
}

interface WavInfo {
  sampleRate: number;
  bytesPerSecond: number;
  audioDuration: number;
  headerSize: number;
  fmtChunk: Uint8Array; // bytes 20..36 of the source header
  isWav: boolean;
}

interface SourceWindowResult {
  words: SourceTrackWord[];
  language: string;
  provider: string;
}

// ═══════════════════════════════════════════════════════════════════════
// MAIN ENTRY POINT
// ═══════════════════════════════════════════════════════════════════════

export async function clientTranscribe(
  audioBlob: Blob,
  videoDuration: number,
  speechRegions: SpeechRegion[],
  signal?: AbortSignal,
  onProgress?: ProgressFn
): Promise<TranscriptionResult> {
  onProgress?.("transcribing", 4, "Preparing audio data...");
  const rawBytes = new Uint8Array(await audioBlob.arrayBuffer());
  const format = getAudioFormat(audioBlob.type);
  const wavInfo = parseWavHeader(rawBytes, format);

  const duration =
    videoDuration && isFinite(videoDuration) && videoDuration > 0
      ? videoDuration
      : wavInfo.audioDuration;

  const warnings: string[] = [];

  // Plan transcription windows.
  const hasVad = wavInfo.isWav && speechRegions.length > 0;
  const windows = hasVad
    ? planSilenceAlignedWindows(speechRegions, Math.min(duration, wavInfo.audioDuration))
    : planUniformWindows(Math.min(duration, wavInfo.audioDuration));

  console.log(
    `[Transcribe] ${windows.length} windows (${hasVad ? "silence-aligned" : "uniform"}), ` +
      `duration ${duration.toFixed(1)}s, ${speechRegions.length} speech regions`
  );

  // Transcribe windows in parallel.
  onProgress?.("transcribing", 8, "Transcribing with Whisper AI...");

  const perWindow = await transcribeWindows(
    rawBytes,
    wavInfo,
    windows,
    format,
    signal,
    (done, total, langsFound) => {
      onProgress?.(
        "transcribing",
        8 + Math.round((done / total) * 74),
        `Transcribing ${done}/${total} segments...`
      );
      void langsFound;
    }
  );

  const wordWindows: SourceTrackWord[][] = [];
  const providers = new Set<string>();
  let failCount = 0;
  for (const r of perWindow) {
    if (r) {
      wordWindows.push(r.words);
      if (r.provider !== "unknown") providers.add(r.provider);
    }
    else failCount++;
  }
  if (failCount > 0) {
    warnings.push(`${failCount} transcription window(s) failed after retries.`);
  }
  if (providers.size > 0) {
    warnings.push(`Timed source provider: ${[...providers].join(", ")}.`);
  }

  let captions = buildSourceCaptionTrack(wordWindows);

  if (captions.length === 0 && windows.length > 0) {
    throw new Error(
      `Transcription failed — every window failed (${failCount}/${windows.length}).`
    );
  }

  // Remove overlapping repetition artifacts.
  // Whisper loops on silence/music ("you you you", repeated phrases). Collapse
  // consecutive identical captions and record how many were removed.
  onProgress?.("verifying", 83, "Checking for repetition artifacts...");
  {
    const before = captions.length;
    captions = removeRepetitions(captions);
    const removed = before - captions.length;
    if (removed > 0) warnings.push(`Removed ${removed} repeated/looping caption(s).`);
  }

  // Remove captions that do not intersect detected speech.
  // Drop captions that sit entirely in VAD-detected silence (hallucinations
  // Whisper emits over non-speech audio).
  if (hasVad) {
    const before = captions.length;
    captions = removeSilenceFalsePositives(captions, speechRegions);
    const removed = before - captions.length;
    if (removed > 0)
      warnings.push(`Removed ${removed} caption(s) with no matching speech.`);
  }

  // Recover uncovered speech with short timed requests.
  if (hasVad) {
    for (let pass = 0; pass < RECOVERY_PASSES; pass++) {
      checkAborted(signal);
      const gaps = findUncoveredSpeech(
        speechRegions,
        captions.map((c) => ({ start: c.start, end: c.end })),
        GAP_MIN_S
      );
      if (gaps.length === 0) break;

      onProgress?.(
        "verifying",
        84 + pass * 4,
        `Recovering ${gaps.length} missed segment(s)...`
      );
      console.log(
        `[Verify] Pass ${pass + 1}: ${gaps.length} uncovered speech gap(s)`
      );

      const recoveredWindows = await recoverGaps(
        rawBytes,
        wavInfo,
        gaps,
        format,
        signal
      );
      if (recoveredWindows.length === 0) break;
      wordWindows.push(...recoveredWindows);
      captions = buildSourceCaptionTrack(wordWindows);
    }
  }

  // Clamp provider timestamps to media bounds.
  onProgress?.("verifying", 92, "Aligning timestamps...");
  captions = sanitizeTimestamps(captions, duration);

  // Audit the completed source track.
  // Independent audit of the finished track: ordering, overlaps, bounds,
  // empty text, and speech-rate anomalies. Reports issues; never silent.
  onProgress?.("verifying", 94, "Verifying caption integrity...");
  const integrity = verifyIntegrity(captions, duration);
  if (integrity.issues.length > 0) {
    warnings.push(...integrity.issues);
  }
  console.log(
    `[Verify] Integrity: ${integrity.ok ? "OK" : "issues"} — ${integrity.issues.length} issue(s)`
  );

  // Consolidate language diagnostics and coverage statistics.
  const detectedLanguage = dominantLanguage(captions);
  const languageSpans = buildLanguageSpans(captions);
  const coverage = hasVad
    ? computeCoverage(speechRegions, captions)
    : undefined;
  const unresolvedSpeech = hasVad
    ? findUncoveredSpeech(
        speechRegions,
        captions.map((caption) => ({
          start: caption.start,
          end: caption.end,
        })),
        0.05
      )
    : [];
  const longestUnresolvedGap = unresolvedSpeech.reduce(
    (longest, gap) => Math.max(longest, gap.end - gap.start),
    0
  );

  if (coverage !== undefined && coverage < 0.9) {
    warnings.push(
      `Only ${Math.round(coverage * 100)}% of detected speech was captioned.`
    );
  }

  if (longestUnresolvedGap >= MAX_UNRESOLVED_SPEECH_GAP_S) {
    const coveragePercent = Math.round((coverage ?? 0) * 100);
    throw new Error(
      `Could not reliably caption ${longestUnresolvedGap.toFixed(1)}s of detected speech ` +
        `after recovery (${coveragePercent}% coverage). Please retry or use a clearer audio source.`
    );
  }

  console.log(
    `[Transcribe] Done: ${captions.length} captions, lang=${detectedLanguage}, ` +
      `coverage=${coverage !== undefined ? Math.round(coverage * 100) + "%" : "n/a"}, ` +
      `${warnings.length} warning(s)`
  );

  onProgress?.("verifying", 96, `Verified ${captions.length} captions`);

  return {
    captions: captions.map((c, i) => ({ ...c, index: i + 1 })),
    detectedLanguage,
    duration,
    coverage,
    languageSpans,
    warnings,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// WINDOW PLANNING
// ═══════════════════════════════════════════════════════════════════════

/** Cut windows only at silences between speech regions, with overlap. */
function planSilenceAlignedWindows(
  regions: SpeechRegion[],
  duration: number
): Window[] {
  const merged = mergeRegions(regions, 0.2);
  if (merged.length === 0) return planUniformWindows(duration);

  const coverageStart = Math.max(0, merged[0].start - 0.15);
  const coverageEnd = Math.min(duration, merged[merged.length - 1].end + 0.15);

  // Silence midpoints = natural cut candidates.
  const cuts: number[] = [];
  for (let i = 0; i < merged.length - 1; i++) {
    cuts.push((merged[i].end + merged[i + 1].start) / 2);
  }

  const windows: Window[] = [];
  let cursor = coverageStart;
  let idx = 0;
  let guard = 0;

  while (cursor < coverageEnd - 0.05 && guard++ < 10000) {
    const idealEnd = cursor + TARGET_WINDOW_S;
    if (idealEnd >= coverageEnd) {
      windows.push({ startTime: cursor, endTime: coverageEnd, index: idx++ });
      break;
    }

    const lo = cursor + MIN_WINDOW_S;
    const hi = cursor + MAX_WINDOW_S;
    let cut = nearestCut(cuts, idealEnd, lo, hi);
    if (cut === null) cut = Math.min(idealEnd, coverageEnd);

    windows.push({ startTime: cursor, endTime: cut, index: idx++ });
    const next = cut - WINDOW_OVERLAP_S;
    cursor = next > cursor + MIN_WINDOW_S / 2 ? next : cut; // always advance
  }

  return windows.length ? windows : planUniformWindows(duration);
}

/** Uniform fallback windows covering [0, duration] with overlap. */
function planUniformWindows(duration: number): Window[] {
  const windows: Window[] = [];
  if (duration <= 0) return windows;
  let cursor = 0;
  let idx = 0;
  while (cursor < duration - 0.05) {
    const end = Math.min(cursor + TARGET_WINDOW_S, duration);
    windows.push({ startTime: cursor, endTime: end, index: idx++ });
    if (end >= duration) break;
    cursor = end - WINDOW_OVERLAP_S;
  }
  return windows;
}

function nearestCut(
  cuts: number[],
  ideal: number,
  lo: number,
  hi: number
): number | null {
  let best: number | null = null;
  let bestDist = Infinity;
  for (const c of cuts) {
    if (c < lo || c > hi) continue;
    const d = Math.abs(c - ideal);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

// ═══════════════════════════════════════════════════════════════════════
// PARALLEL TRANSCRIPTION
// ═══════════════════════════════════════════════════════════════════════

async function transcribeWindows(
  rawBytes: Uint8Array,
  wavInfo: WavInfo,
  windows: Window[],
  format: string,
  signal: AbortSignal | undefined,
  onTick: (done: number, total: number, langs: number) => void
): Promise<(SourceWindowResult | null)[]> {
  const results: (SourceWindowResult | null)[] = new Array(windows.length).fill(
    null
  );
  const langs = new Set<string>();
  let done = 0;

  for (let batch = 0; batch < windows.length; batch += PARALLEL_CHUNKS) {
    checkAborted(signal);
    const slice = windows.slice(batch, batch + PARALLEL_CHUNKS);

    const settled = await Promise.allSettled(
      slice.map((w) => transcribeWindow(rawBytes, wavInfo, w, format, signal))
    );

    for (let j = 0; j < settled.length; j++) {
      const w = slice[j];
      const s = settled[j];
      done++;
      if (s.status === "fulfilled" && s.value) {
        results[w.index] = s.value;
        if (s.value.language && s.value.language !== "unknown")
          langs.add(s.value.language);
      } else {
        console.error(
          `[Whisper] Window ${w.index + 1} (${w.startTime.toFixed(1)}-${w.endTime.toFixed(1)}s) FAILED`
        );
      }
    }
    onTick(done, windows.length, langs.size);

    if (batch + PARALLEL_CHUNKS < windows.length) await sleep(250);
  }

  return results;
}

async function transcribeWindow(
  rawBytes: Uint8Array,
  wavInfo: WavInfo,
  win: Window,
  format: string,
  signal?: AbortSignal
): Promise<SourceWindowResult | null> {
  const clip = buildClip(rawBytes, wavInfo, win.startTime, win.endTime, format);
  if (!clip || clip.length === 0) {
    return { words: [], language: "unknown", provider: "unknown" };
  }
  const base64 = uint8ArrayToBase64(clip);

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    checkAborted(signal);
    try {
      const response = await fetch("/api/whisper", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          audio: base64,
          format,
          startTime: win.startTime,
        }),
        signal,
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        const message =
          (err as { error?: string }).error || `Status ${response.status}`;
        if (response.status >= 400 && response.status < 500) {
          console.warn(
            `[Whisper] Window ${win.index + 1} stopped: ${message}`
          );
          return null;
        }
        throw new Error(message);
      }

      const data = await response.json();
      const language = data.language || "unknown";
      const provider = data.provider || "unknown";
      const words = parseTimedWords(data.words, language);

      if (words.length > 0) {
        return { words, language, provider };
      }

      console.warn(
        `[Whisper] Window ${win.index + 1} returned no timed segments`
      );
      return null;
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") throw err;
      console.warn(
        `[Whisper] Window ${win.index + 1} attempt ${attempt}/${MAX_RETRIES}: ${
          err instanceof Error ? err.message : err
        }`
      );
      if (attempt < MAX_RETRIES)
        await sleep(RETRY_BASE_DELAY_MS * Math.pow(2, attempt - 1));
    }
  }
  return null;
}

// ═══════════════════════════════════════════════════════════════════════
// GAP RECOVERY
// ═══════════════════════════════════════════════════════════════════════

async function recoverGaps(
  rawBytes: Uint8Array,
  wavInfo: WavInfo,
  gaps: SpeechRegion[],
  format: string,
  signal?: AbortSignal
): Promise<SourceTrackWord[][]> {
  const windows: Window[] = [];
  let index = 0;
  for (const gap of gaps) {
    const regionStart = Math.max(0, gap.start - GAP_PAD_S);
    const regionEnd = Math.min(wavInfo.audioDuration, gap.end + GAP_PAD_S);
    let cursor = regionStart;
    while (cursor < regionEnd - 0.05) {
      const endTime = Math.min(cursor + RECOVERY_WINDOW_S, regionEnd);
      windows.push({ startTime: cursor, endTime, index: index++ });
      if (endTime >= regionEnd) break;
      cursor = Math.max(cursor + 0.1, endTime - RECOVERY_OVERLAP_S);
    }
  }

  const recovered: SourceTrackWord[][] = [];
  for (let batch = 0; batch < windows.length; batch += PARALLEL_CHUNKS) {
    checkAborted(signal);
    const slice = windows.slice(batch, batch + PARALLEL_CHUNKS);
    const settled = await Promise.allSettled(
      slice.map((w) => transcribeWindow(rawBytes, wavInfo, w, format, signal))
    );
    for (const s of settled) {
      if (s.status === "fulfilled" && s.value) recovered.push(s.value.words);
    }
    if (batch + PARALLEL_CHUNKS < windows.length) await sleep(250);
  }
  return recovered;
}

// ═══════════════════════════════════════════════════════════════════════
// PROVIDER RESPONSE → TIMED WORDS
// ═══════════════════════════════════════════════════════════════════════

function parseTimedWords(
  input: unknown,
  language: string
): SourceTrackWord[] {
  if (!Array.isArray(input)) return [];

  return input.flatMap((value) => {
    if (!value || typeof value !== "object") return [];
    const word = value as {
      text?: unknown;
      word?: unknown;
      start?: unknown;
      end?: unknown;
      language?: unknown;
    };
    const text =
      typeof word.text === "string"
        ? word.text.trim()
        : typeof word.word === "string"
          ? word.word.trim()
          : "";
    if (
      !text ||
      typeof word.start !== "number" ||
      !Number.isFinite(word.start) ||
      typeof word.end !== "number" ||
      !Number.isFinite(word.end) ||
      word.end < word.start
    ) {
      return [];
    }

    return [
      {
        text,
        start: word.start,
        end: word.end,
        language:
          typeof word.language === "string" ? word.language : language,
      },
    ];
  });
}

// ═══════════════════════════════════════════════════════════════════════
// TIMESTAMP SANITATION
// ═══════════════════════════════════════════════════════════════════════

function sortCaptions(caps: Caption[]): Caption[] {
  return [...caps].sort((a, b) => a.start - b.start || a.end - b.end);
}

function sanitizeTimestamps(caps: Caption[], duration: number): Caption[] {
  const sorted = sortCaptions(caps);
  const out: Caption[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let { start, end } = sorted[i];
    start = clamp(start, 0, duration);
    const next = sorted[i + 1];
    const nextStart = next ? clamp(next.start, 0, duration) : duration;
    const hardEnd = Math.max(start, Math.min(duration, nextStart));
    end = clamp(end, start, hardEnd);
    if (end - start < MIN_CAPTION_S && hardEnd - start >= MIN_CAPTION_S) {
      end = start + MIN_CAPTION_S;
    }
    out.push({ ...sorted[i], start: round2(start), end: round2(end) });
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// HALLUCINATION / REPETITION CHECK
// ═══════════════════════════════════════════════════════════════════════

/** Remove overlapping or immediately adjacent identical provider artifacts. */
function removeRepetitions(caps: Caption[]): Caption[] {
  const out: Caption[] = [];
  for (const c of caps) {
    const norm = normalize(c.text);
    const prev = out[out.length - 1];
    if (
      prev &&
      norm &&
      normalize(prev.text) === norm &&
      c.start - prev.end <= 0.35
    ) {
      continue;
    }
    out.push({ ...c });
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// SILENCE FALSE-POSITIVE CHECK
// ═══════════════════════════════════════════════════════════════════════

/** Drop captions that fall entirely in VAD silence (no nearby speech). */
function removeSilenceFalsePositives(
  caps: Caption[],
  regions: SpeechRegion[]
): Caption[] {
  if (regions.length === 0) return caps;
  const PROXIMITY = 0.6; // seconds of grace around a speech region
  return caps.filter((c) => {
    for (const r of regions) {
      const overlap = Math.min(c.end, r.end) - Math.max(c.start, r.start);
      if (overlap > 0) return true; // overlaps real speech → keep
      if (c.start < r.end + PROXIMITY && c.end > r.start - PROXIMITY) return true;
    }
    return false; // isolated in silence → hallucination
  });
}

// ═══════════════════════════════════════════════════════════════════════
// FINAL INTEGRITY CHECK
// ═══════════════════════════════════════════════════════════════════════

interface IntegrityReport {
  ok: boolean;
  issues: string[];
}

/** Audit the finished caption track for structural + plausibility problems. */
function verifyIntegrity(caps: Caption[], duration: number): IntegrityReport {
  const issues: string[] = [];
  let overlaps = 0;
  let outOfOrder = 0;
  let empties = 0;
  let outOfBounds = 0;
  let tooFast = 0;

  for (let i = 0; i < caps.length; i++) {
    const c = caps[i];
    if (!c.text || !c.text.trim()) empties++;
    if (c.start < -0.01 || c.end > duration + 0.6) outOfBounds++;
    if (c.end < c.start) outOfOrder++;
    const next = caps[i + 1];
    if (next && next.start < c.start - 0.01) outOfOrder++;
    if (next && next.start < c.end - 0.05) overlaps++;

    const dur = c.end - c.start;
    const words = c.text.trim().split(/\s+/).filter(Boolean).length;
    if (dur > 0 && words / dur > 9) tooFast++; // >9 words/sec ≈ implausible
  }

  if (empties > 0) issues.push(`${empties} empty caption(s).`);
  if (outOfOrder > 0) issues.push(`${outOfOrder} out-of-order caption(s).`);
  if (overlaps > 0) issues.push(`${overlaps} overlapping caption(s).`);
  if (outOfBounds > 0) issues.push(`${outOfBounds} out-of-bounds caption(s).`);
  if (tooFast > 0)
    issues.push(`${tooFast} caption(s) with implausible speech rate.`);

  return { ok: issues.length === 0, issues };
}

// ═══════════════════════════════════════════════════════════════════════
// LANGUAGE CONSOLIDATION & COVERAGE
// ═══════════════════════════════════════════════════════════════════════

function dominantLanguage(caps: Caption[]): string {
  const weight: Record<string, number> = {};
  for (const c of caps) {
    const l = c.lang || "unknown";
    if (l === "unknown") continue;
    weight[l] = (weight[l] || 0) + Math.max(c.end - c.start, 0.1);
  }
  let best = "auto";
  let max = 0;
  for (const [l, w] of Object.entries(weight)) {
    if (w > max) {
      max = w;
      best = l;
    }
  }
  return best;
}

function buildLanguageSpans(caps: Caption[]): LanguageSpan[] {
  const spans: LanguageSpan[] = [];
  for (const c of caps) {
    const lang = c.lang || "unknown";
    const last = spans[spans.length - 1];
    if (last && last.lang === lang && c.start - last.end < 2.5) {
      last.end = c.end;
    } else {
      spans.push({ lang, start: c.start, end: c.end });
    }
  }
  return spans;
}

function computeCoverage(regions: SpeechRegion[], caps: Caption[]): number {
  const speech = mergeRegions(regions, 0).reduce(
    (s, r) => s + (r.end - r.start),
    0
  );
  if (speech <= 0) return 1;
  const uncovered = findUncoveredSpeech(
    regions,
    caps.map((c) => ({ start: c.start, end: c.end })),
    0.05
  ).reduce((s, r) => s + (r.end - r.start), 0);
  return clamp(1 - uncovered / speech, 0, 1);
}

// ═══════════════════════════════════════════════════════════════════════
// WAV HEADER PARSING & CLIP BUILDING
// ═══════════════════════════════════════════════════════════════════════

function parseWavHeader(rawBytes: Uint8Array, format: string): WavInfo {
  const isWav = format === "wav" && rawBytes.length >= 44;
  if (!isWav) {
    const bps = 32000;
    return {
      sampleRate: 16000,
      bytesPerSecond: bps,
      audioDuration: rawBytes.length / bps,
      headerSize: 0,
      fmtChunk: new Uint8Array(16),
      isWav: false,
    };
  }
  const view = new DataView(rawBytes.buffer, rawBytes.byteOffset);
  const sampleRate = view.getUint32(24, true);
  const bytesPerSecond = view.getUint32(28, true) || 32000;
  const headerSize = 44;
  const dataBytes = rawBytes.length - headerSize;
  return {
    sampleRate,
    bytesPerSecond,
    audioDuration: dataBytes / bytesPerSecond,
    headerSize,
    fmtChunk: rawBytes.slice(20, 36),
    isWav: true,
  };
}

/** Build a self-contained clip for [startTime, endTime]. */
function buildClip(
  rawBytes: Uint8Array,
  wavInfo: WavInfo,
  startTime: number,
  endTime: number,
  format: string
): Uint8Array | null {
  if (!wavInfo.isWav) {
    // Non-WAV fallback: best-effort raw byte slice (compressed formats can't
    // be sliced cleanly — this path only runs when audio extraction failed).
    const bps = wavInfo.bytesPerSecond;
    const s = Math.min(rawBytes.length, Math.floor(startTime * bps));
    const e = Math.min(rawBytes.length, Math.floor(endTime * bps));
    return e > s ? rawBytes.slice(s, e) : rawBytes;
  }

  const { headerSize, bytesPerSecond, fmtChunk } = wavInfo;
  // Align to a 2-byte sample boundary (16-bit mono).
  let startByte = headerSize + Math.floor(startTime * bytesPerSecond);
  let endByte = headerSize + Math.ceil(endTime * bytesPerSecond);
  startByte -= (startByte - headerSize) % 2;
  endByte -= (endByte - headerSize) % 2;
  startByte = Math.max(headerSize, Math.min(startByte, rawBytes.length));
  endByte = Math.max(startByte, Math.min(endByte, rawBytes.length));

  const dataSize = endByte - startByte;
  if (dataSize <= 0) return null;

  const clip = new Uint8Array(44 + dataSize);
  const dv = new DataView(clip.buffer);
  writeStr(clip, 0, "RIFF");
  dv.setUint32(4, 36 + dataSize, true);
  writeStr(clip, 8, "WAVE");
  writeStr(clip, 12, "fmt ");
  dv.setUint32(16, 16, true);
  clip.set(fmtChunk, 20);
  writeStr(clip, 36, "data");
  dv.setUint32(40, dataSize, true);
  clip.set(rawBytes.slice(startByte, endByte), 44);

  void format;
  return clip;
}

// ═══════════════════════════════════════════════════════════════════════
// UTILITIES
// ═══════════════════════════════════════════════════════════════════════

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function round2(n: number): number {
  return parseFloat(n.toFixed(2));
}

function getAudioFormat(mimeType: string): string {
  if (mimeType.includes("wav")) return "wav";
  if (mimeType.includes("mp3") || mimeType.includes("mpeg")) return "mp3";
  if (mimeType.includes("webm")) return "webm";
  if (mimeType.includes("mp4")) return "mp4";
  if (mimeType.includes("ogg")) return "ogg";
  return "wav";
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 32768;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function writeStr(arr: Uint8Array, offset: number, str: string): void {
  for (let i = 0; i < str.length; i++) arr[offset + i] = str.charCodeAt(i);
}

function checkAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
