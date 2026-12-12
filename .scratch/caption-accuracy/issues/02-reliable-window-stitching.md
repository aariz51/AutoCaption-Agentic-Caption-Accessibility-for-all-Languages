# 02 — Reliable window stitching and recovery

**What to build:** Produce one clean caption track from overlapping transcription windows without repeated boundary words, dropped short speech bursts, invalid timing, or silence-only captions.

**Blocked by:** 01 — Guarded transcript consensus.

**Status:** completed-locally

- [x] Overlapping windows do not duplicate repeated boundary words even when caption grouping differs.
- [x] Short uncovered speech regions are retried when they are plausibly speech.
- [x] Final captions are non-empty, ordered, bounded, and non-overlapping.
- [x] Coverage and warnings describe unresolved gaps instead of hiding them.
- [x] Behavior is covered through the public `clientTranscribe` seam.
