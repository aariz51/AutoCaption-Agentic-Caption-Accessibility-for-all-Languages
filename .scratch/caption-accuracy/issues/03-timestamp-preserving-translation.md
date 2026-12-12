# 03 — Timestamp-preserving multilingual transformation

**What to build:** Translate or transliterate a validated source caption track into any selected language while preserving caption identity, order, and timing exactly.

**Blocked by:** 01 — Guarded transcript consensus.

**Status:** completed-locally

- [x] Structured translation output maps by stable caption ID, never by array position alone.
- [x] Missing, duplicated, malformed, or unknown IDs trigger provider fallback; final failure preserves validated source captions.
- [x] Caption count, indices, start times, and end times remain literal matches to the source track.
- [x] Roman Urdu output is Latin script without deleting a non-Latin response into placeholder text.
- [x] Multiple native scripts and mixed technical terms have deterministic and opt-in live coverage.
