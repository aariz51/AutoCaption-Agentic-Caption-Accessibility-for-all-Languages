# 04 — Context-safe wording repair

**What to build:** Use whole-video context to repair genuine transcription or translation errors without translating source speech, replacing valid words, or changing timestamps.

**Blocked by:** 01 — Guarded transcript consensus; 03 — Timestamp-preserving multilingual transformation.

**Status:** completed-locally

- [x] Agent repairs pass a deterministic local-change and script guard.
- [x] Broad rewrites of valid Roman Urdu words are rejected.
- [x] Every accepted repair preserves caption identity and timing.
- [x] Agent failure or rejected repair returns the previous validated text.
- [x] Repair counts reflect accepted changed captions.
