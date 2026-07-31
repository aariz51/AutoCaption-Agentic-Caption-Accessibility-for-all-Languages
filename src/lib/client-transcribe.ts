/**
 * Client-Side Transcription Orchestrator (Server-Proxied Whisper)
 *
 * v6 — AGENTIC, COVERAGE-FIRST PIPELINE
 *
 * Layers implemented here (see docs/AGENTIC_PIPELINE.md):
 *   L3  Silence-aware segmentation — cut transcription windows only at
 *       silences (from VAD), with a small overlap so no boundary word is lost.
 *       Falls back to uniform windows when VAD is unavailable.
 *   L4  Parallel transcription agents — Whisper verbose_json, per-window
 *       language detection, 3x retry with backoff.
 *   L5  Merge & dedup — stitch windows onto one timeline, remove the
 *       duplicate segments created by the overlaps.
 *   L6  Coverage / gap recovery — compare against VAD speech regions and
 *       re-transcribe any speech left uncovered. THIS fixes dropped captions.
 *   L7  Timestamp sanitation — sort, de-overlap, clamp, min-length.
 *   L8  Language consolidation — attach source language + build spans.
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

// ── Tunables ───────────────────────────────────────────────────────────
const TARGET_WINDOW_S = 24; // preferred transcription window length
const MAX_WINDOW_S = 30; // hard cap (keeps base64 well under Vercel 4.5MB)
const MIN_WINDOW_S = 6; // avoid tiny windows
const WINDOW_OVERLAP_S = 0.8; // overlap between windows → no boundary loss
const PARALLEL_CHUNKS = 3;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1500;
const MAX_WORDS_PER_CAPTION = 5;
const MIN_CAPTION_S = 0.4;
// Gap recovery
const GAP_MIN_S = 2.0; // uncovered speech longer than this is recovered
const GAP_PAD_S = 0.4; // padding around a recovered clip
const RECOVERY_PASSES = 2;

type ProgressFn = (stage: string, progress: number, message: string) => void;

interface WhisperSegment {
  id?: number;
  start: number;
  end: number;
  text: string;
  language?: string;
}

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

  // ── L3: plan transcription windows ─────────────────────────────────
  const hasVad = wavInfo.isWav && speechRegions.length > 0;
  const windows = hasVad
    ? planSilenceAlignedWindows(speechRegions, Math.min(duration, wavInfo.audioDuration))
    : planUniformWindows(Math.min(duration, wavInfo.audioDuration));

  console.log(
    `[Transcribe] ${windows.length} windows (${hasVad ? "silence-aligned" : "uniform"}), ` +
      `duration ${duration.toFixed(1)}s, ${speechRegions.length} speech regions`
  );

  // ── L4: transcribe windows in parallel ─────────────────────────────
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

  let captions: Caption[] = [];
  let failCount = 0;
  for (const r of perWindow) {
    if (r) captions.push(...r);
    else failCount++;
  }
  if (failCount > 0) {
    warnings.push(`${failCount} transcription window(s) failed after retries.`);
  }

  // ── L5: merge & dedup ──────────────────────────────────────────────
  captions = dedupeCaptions(sortCaptions(captions));

  if (captions.length === 0 && windows.length > 0) {
    throw new Error(
      `Transcription failed — every window failed (${failCount}/${windows.length}).`
    );
  }

  // ── L11: hallucination / repetition verifier ───────────────────────
  // Whisper loops on silence/music ("you you you", repeated phrases). Collapse
  // consecutive identical captions and record how many were removed.
  onProgress?.("verifying", 83, "Checking for repetition artifacts...");
  {
    const before = captions.length;
    captions = removeRepetitions(captions);
    const removed = before - captions.length;
    if (removed > 0) warnings.push(`Removed ${removed} repeated/looping caption(s).`);
  }

  // ── L12: silence false-positive verifier ───────────────────────────
  // Drop captions that sit entirely in VAD-detected silence (hallucinations
  // Whisper emits over non-speech audio).
  if (hasVad) {
    const before = captions.length;
    captions = removeSilenceFalsePositives(captions, speechRegions);
    const removed = before - captions.length;
    if (removed > 0)
      warnings.push(`Removed ${removed} caption(s) with no matching speech.`);
  }

  // ── L6: coverage / gap recovery ────────────────────────────────────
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

      const recovered = await recoverGaps(
        rawBytes,
        wavInfo,
        gaps,
        format,
        signal
      );
      if (recovered.length === 0) break;
      captions = dedupeCaptions(sortCaptions([...captions, ...recovered]));
    }
  }

  // ── L7: timestamp sanitation ───────────────────────────────────────
  onProgress?.("verifying", 92, "Aligning timestamps...");
  captions = sanitizeTimestamps(captions, duration);

  // ── L13: final integrity verifier ──────────────────────────────────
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

  // ── L8: language consolidation + coverage stats ────────────────────
  const detectedLanguage = dominantLanguage(captions);
  const languageSpans = buildLanguageSpans(captions);
  const coverage = hasVad
    ? computeCoverage(speechRegions, captions)
    : undefined;

  if (coverage !== undefined && coverage < 0.9) {
    warnings.push(
      `Only ${Math.round(coverage * 100)}% of detected speech was captioned.`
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
// L3 — WINDOW PLANNING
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
// L4 — PARALLEL TRANSCRIPTION
// ═══════════════════════════════════════════════════════════════════════

async function transcribeWindows(
  rawBytes: Uint8Array,
  wavInfo: WavInfo,
  windows: Window[],
  format: string,
  signal: AbortSignal | undefined,
  onTick: (done: number, total: number, langs: number) => void
): Promise<(Caption[] | null)[]> {
  const results: (Caption[] | null)[] = new Array(windows.length).fill(null);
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
        results[w.index] = s.value.captions;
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
): Promise<{ captions: Caption[]; language: string } | null> {
  const clip = buildClip(rawBytes, wavInfo, win.startTime, win.endTime, format);
  if (!clip || clip.length === 0) return { captions: [], language: "unknown" };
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
        throw new Error((err as { error?: string }).error || `Status ${response.status}`);
      }

      const data = await response.json();
      const segments: WhisperSegment[] = data.segments || [];
      const text = (data.text || "").trim();
      const language = data.language || "unknown";

      let caps: Caption[];
      if (data.hasSegments && segments.length > 0) {
        caps = segmentsToCaptions(segments, win.startTime, win.endTime, language);
      } else if (text) {
        caps = distributeText(text, win.startTime, win.endTime, language);
      } else {
        caps = [];
      }
      return { captions: caps, language };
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
// L6 — GAP RECOVERY
// ═══════════════════════════════════════════════════════════════════════

async function recoverGaps(
  rawBytes: Uint8Array,
  wavInfo: WavInfo,
  gaps: SpeechRegion[],
  format: string,
  signal?: AbortSignal
): Promise<Caption[]> {
  const windows: Window[] = gaps.map((g, i) => ({
    startTime: Math.max(0, g.start - GAP_PAD_S),
    endTime: Math.min(wavInfo.audioDuration, g.end + GAP_PAD_S),
    index: i,
  }));

  const recovered: Caption[] = [];
  for (let batch = 0; batch < windows.length; batch += PARALLEL_CHUNKS) {
    checkAborted(signal);
    const slice = windows.slice(batch, batch + PARALLEL_CHUNKS);
    const settled = await Promise.allSettled(
      slice.map((w) => transcribeWindow(rawBytes, wavInfo, w, format, signal))
    );
    for (const s of settled) {
      if (s.status === "fulfilled" && s.value) recovered.push(...s.value.captions);
    }
    if (batch + PARALLEL_CHUNKS < windows.length) await sleep(250);
  }
  return recovered;
}

// ═══════════════════════════════════════════════════════════════════════
// SEGMENTS → CAPTIONS
// ═══════════════════════════════════════════════════════════════════════

function segmentsToCaptions(
  segments: WhisperSegment[],
  winStart: number,
  winEnd: number,
  language: string
): Caption[] {
  const captions: Caption[] = [];
  for (const seg of segments) {
    const text = (seg.text || "").trim();
    if (!text) continue;
    // Whisper occasionally emits ghost segments slightly outside the window.
    const s = clamp(seg.start, winStart - 0.5, winEnd + 0.5);
    const e = clamp(seg.end, s, winEnd + 0.5);

    const words = text.split(/\s+/);
    if (words.length <= MAX_WORDS_PER_CAPTION) {
      captions.push({ index: 0, start: s, end: e, text, lang: language });
    } else {
      const dur = Math.max(e - s, 0.5);
      const pieces = chunkWords(words, MAX_WORDS_PER_CAPTION);
      for (let i = 0; i < pieces.length; i++) {
        captions.push({
          index: 0,
          start: round2(s + (i / pieces.length) * dur),
          end: round2(s + ((i + 1) / pieces.length) * dur),
          text: pieces[i],
          lang: language,
        });
      }
    }
  }
  return captions;
}

function distributeText(
  text: string,
  winStart: number,
  winEnd: number,
  language: string
): Caption[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  const dur = Math.max(winEnd - winStart, 0.5);
  const pieces = chunkWords(trimmed.split(/\s+/), MAX_WORDS_PER_CAPTION);
  const captions: Caption[] = [];
  for (let i = 0; i < pieces.length; i++) {
    const start = winStart + (i / pieces.length) * dur;
    const end = winStart + ((i + 1) / pieces.length) * dur;
    captions.push({
      index: 0,
      start: round2(start),
      end: round2(Math.max(end, start + MIN_CAPTION_S)),
      text: pieces[i],
      lang: language,
    });
  }
  return captions;
}

// ═══════════════════════════════════════════════════════════════════════
// L5 — MERGE / DEDUP  &  L7 — SANITATION
// ═══════════════════════════════════════════════════════════════════════

function sortCaptions(caps: Caption[]): Caption[] {
  return [...caps].sort((a, b) => a.start - b.start || a.end - b.end);
}

/** Remove near-duplicate segments produced by overlapping windows. */
function dedupeCaptions(caps: Caption[]): Caption[] {
  const out: Caption[] = [];
  for (const cur of caps) {
    let duplicate = false;
    // Only compare against recent kept captions (timeline is sorted).
    for (let k = out.length - 1; k >= 0 && k >= out.length - 6; k--) {
      const prev = out[k];
      if (prev.end < cur.start - 1.5) break; // too far back to overlap
      if (timeIoU(prev, cur) > 0.45 && textSimilar(prev.text, cur.text)) {
        duplicate = true;
        // keep the longer-duration one
        if (cur.end - cur.start > prev.end - prev.start) out[k] = cur;
        break;
      }
    }
    if (!duplicate) out.push(cur);
  }
  return out;
}

function sanitizeTimestamps(caps: Caption[], duration: number): Caption[] {
  const sorted = sortCaptions(caps);
  const out: Caption[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let { start, end } = sorted[i];
    start = clamp(start, 0, duration);
    end = clamp(end, start + MIN_CAPTION_S, duration + 0.5);
    // No overlap with the next caption's start.
    const next = sorted[i + 1];
    if (next && end > next.start) end = Math.max(start + MIN_CAPTION_S, next.start);
    if (end <= start) end = start + MIN_CAPTION_S;
    out.push({ ...sorted[i], start: round2(start), end: round2(end) });
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// L11 — HALLUCINATION / REPETITION VERIFIER
// ═══════════════════════════════════════════════════════════════════════

/** Collapse consecutive identical captions (Whisper repetition loops). */
function removeRepetitions(caps: Caption[]): Caption[] {
  const out: Caption[] = [];
  let runText = "";
  let runCount = 0;
  for (const c of caps) {
    const norm = normalize(c.text);
    const prev = out[out.length - 1];
    if (prev && norm && normalize(prev.text) === norm) {
      // Same phrase back-to-back → extend the previous caption's time, drop dup.
      prev.end = Math.max(prev.end, c.end);
      runCount++;
      // A phrase repeating 4+ times in a row is almost certainly a hallucination
      // loop; the single merged caption already represents it.
      if (norm === runText && runCount >= 4) continue;
      continue;
    }
    runText = norm;
    runCount = 1;
    out.push({ ...c });
  }
  return out;
}

// ═══════════════════════════════════════════════════════════════════════
// L12 — SILENCE FALSE-POSITIVE VERIFIER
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
// L13 — FINAL INTEGRITY VERIFIER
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
// L8 — LANGUAGE CONSOLIDATION & COVERAGE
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

function chunkWords(words: string[], size: number): string[] {
  const out: string[] = [];
  for (let i = 0; i < words.length; i += size) {
    out.push(words.slice(i, i + size).join(" "));
  }
  return out;
}

function timeIoU(a: Caption, b: Caption): number {
  const inter = Math.max(0, Math.min(a.end, b.end) - Math.max(a.start, b.start));
  const union = Math.max(a.end, b.end) - Math.min(a.start, b.start);
  return union > 0 ? inter / union : 0;
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** Token-Jaccard similarity; treats containment as a match too. */
function textSimilar(a: string, b: string): boolean {
  const na = normalize(a);
  const nb = normalize(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.includes(nb) || nb.includes(na)) return true;
  const ta = new Set(na.split(" "));
  const tb = new Set(nb.split(" "));
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter++;
  const union = ta.size + tb.size - inter;
  return union > 0 && inter / union >= 0.6;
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
