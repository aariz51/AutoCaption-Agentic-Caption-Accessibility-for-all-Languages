# 06 — Word-aware coverage recovery

**What to build:** Prevent sparse provider output from masquerading as complete coverage, preserve real repeated speech, and automatically recover active speech in smaller bounded windows.

**Blocked by:** 01 — Guarded transcript consensus; 02 — Reliable window stitching and recovery.

**Status:** completed-locally

- [x] A one-word provider segment cannot remain displayed across a long active-speech interval.
- [x] Identical non-overlapping spoken captions remain separate.
- [x] Sparse caption intervals become uncovered speech rather than inflating coverage.
- [x] Long uncovered regions are split into short overlapping recovery windows.
- [x] Bounded recovery produces a dense, ordered, non-overlapping final track when later provider calls succeed.
- [x] Material unresolved speech gaps produce an explicit failure rather than silent success.
- [x] Structurally weak anchor output escalates to the timestamp fallback even when the primary request returned HTTP 200.
- [x] Same-start caption competitors resolve to one richer non-zero-duration caption.
