import type { Caption } from "@/lib/caption-engine";

export interface SourceTrackWord {
  text: string;
  start: number;
  end: number;
  language: string;
}

const MAX_WORDS = 5;
const MAX_DURATION_SECONDS = 3;
const PAUSE_BOUNDARY_SECONDS = 0.75;
const MAX_OVERLAP_WORDS = 12;

export function buildSourceCaptionTrack(
  windows: SourceTrackWord[][]
): Caption[] {
  const words = mergeWordWindows(windows);
  const captions: Caption[] = [];
  let group: SourceTrackWord[] = [];

  const flush = () => {
    if (group.length === 0) return;
    captions.push({
      index: captions.length + 1,
      start: group[0].start,
      end: group[group.length - 1].end,
      text: group.map((word) => word.text).join(" "),
      lang: group[0].language,
    });
    group = [];
  };

  for (const word of words) {
    const previous = group[group.length - 1];
    if (
      previous &&
      (word.start - previous.end >= PAUSE_BOUNDARY_SECONDS ||
        word.end - group[0].start > MAX_DURATION_SECONDS)
    ) {
      flush();
    }

    group.push(word);
    if (endsSentence(word.text) || group.length >= MAX_WORDS) flush();
  }

  flush();
  return captions;
}

export function removeAdjacentDuplicateCaptions(
  captions: Caption[]
): Caption[] {
  const kept: Caption[] = [];

  for (const caption of captions) {
    const previous = kept[kept.length - 1];
    if (
      previous &&
      normalizePhrase(previous.text) === normalizePhrase(caption.text) &&
      caption.start - previous.end <= 0.35
    ) {
      if (caption.end - caption.start > previous.end - previous.start) {
        kept[kept.length - 1] = caption;
      }
      continue;
    }
    kept.push(caption);
  }

  return kept.map((caption, index) => ({ ...caption, index: index + 1 }));
}

export function mergeUnreadableAdjacentCaptions(
  captions: Caption[]
): Caption[] {
  const merged = captions.map((caption) => ({ ...caption }));

  for (let index = 0; index < merged.length; index += 1) {
    const caption = merged[index];
    if (!isUnreadablyFast(caption)) continue;

    const previous = merged[index - 1];
    const next = merged[index + 1];
    const previousGap = previous ? caption.start - previous.end : Infinity;
    const nextGap = next ? next.start - caption.end : Infinity;

    if (
      next &&
      nextGap <= previousGap &&
      canMergeCaptions(caption, next, nextGap)
    ) {
      merged[index] = {
        ...caption,
        end: next.end,
        text: `${caption.text} ${next.text}`.trim(),
      };
      merged.splice(index + 1, 1);
      continue;
    }

    if (previous && canMergeCaptions(previous, caption, previousGap)) {
      merged[index - 1] = {
        ...previous,
        end: caption.end,
        text: `${previous.text} ${caption.text}`.trim(),
      };
      merged.splice(index, 1);
      index -= 1;
    }
  }

  return merged.map((caption, index) => ({ ...caption, index: index + 1 }));
}

function isUnreadablyFast(caption: Caption): boolean {
  const duration = caption.end - caption.start;
  return duration > 0 && countCaptionWords(caption) / duration > 9;
}

function canMergeCaptions(
  first: Caption,
  second: Caption,
  gap: number
): boolean {
  return (
    gap >= -0.05 &&
    gap <= 0.4 &&
    second.end - first.start <= 3 &&
    countCaptionWords(first) + countCaptionWords(second) <= 10
  );
}

function countCaptionWords(caption: Caption): number {
  return caption.text.trim().split(/\s+/u).filter(Boolean).length;
}

function mergeWordWindows(windows: SourceTrackWord[][]): SourceTrackWord[] {
  const merged: SourceTrackWord[] = [];

  for (const window of windows) {
    const current = window
      .filter(isUsableWord)
      .sort((a, b) => a.start - b.start || a.end - b.end);
    if (current.length === 0) continue;

    const repeatedPrefix = findRepeatedPrefix(merged, current);
    for (const word of current.slice(repeatedPrefix)) {
      const duplicate = merged.some(
        (existing) =>
          normalizeWord(existing.text) === normalizeWord(word.text) &&
          Math.abs(existing.start - word.start) <= 0.45 &&
          Math.min(existing.end, word.end) >= Math.max(existing.start, word.start)
      );
      if (!duplicate) merged.push(word);
    }
  }

  return merged.sort((a, b) => a.start - b.start || a.end - b.end);
}

function findRepeatedPrefix(
  merged: SourceTrackWord[],
  current: SourceTrackWord[]
): number {
  if (
    merged.length === 0 ||
    current[0].start > merged[merged.length - 1].end + 1
  ) {
    return 0;
  }

  const max = Math.min(
    MAX_OVERLAP_WORDS,
    merged.length,
    current.length
  );
  for (let size = max; size >= 1; size -= 1) {
    const previousWords = merged
      .slice(merged.length - size)
      .map((word) => normalizeWord(word.text));
    const currentWords = current
      .slice(0, size)
      .map((word) => normalizeWord(word.text));
    if (
      previousWords.every(
        (word, index) => word.length > 0 && word === currentWords[index]
      )
    ) {
      return size;
    }
  }
  return 0;
}

function isUsableWord(word: SourceTrackWord): boolean {
  return (
    Boolean(word.text.trim()) &&
    Number.isFinite(word.start) &&
    Number.isFinite(word.end) &&
    word.end >= word.start
  );
}

function endsSentence(text: string): boolean {
  return /[.!?؟۔।]["')\]]*$/u.test(text);
}

function normalizeWord(text: string): string {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, "");
}

function normalizePhrase(text: string): string {
  return text
    .normalize("NFKC")
    .toLocaleLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}
