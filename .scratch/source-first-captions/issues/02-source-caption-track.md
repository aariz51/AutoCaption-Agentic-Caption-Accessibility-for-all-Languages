# 02 — Build readable captions from timed source words

**What to build:** Generate a complete, readable source caption track from provider-timed words while preserving pauses, mixed-language wording, and exact audio placement.

**Blocked by:** 01 — Produce one trustworthy timed source track.

**Status:** complete

- [x] Captions are grouped by punctuation, pauses, word count, and duration.
- [x] Overlapping request windows do not duplicate words.
- [x] Plain text is never spread proportionally across a window.
- [x] Captions remain ordered, non-empty, bounded, and non-overlapping.
