# 01 — Guarded transcript consensus

**What to build:** Generate a source transcript whose wording benefits from an independent accuracy agent while retaining validated word timestamps and rejecting translated or incompatible candidate text.

**Blocked by:** None — can start immediately.

**Status:** completed-locally

- [x] Anchor and candidate transcription requests run concurrently.
- [x] Compatible candidate wording is aligned to anchor word timestamps.
- [x] Incompatible script, token ratio, alignment, or failed candidate output falls back to the anchor transcript.
- [x] Latin, Devanagari, Arabic, and incompatible-script behavior is covered at the transcription-service seam.
- [x] The API response identifies timing source, wording source, and whether consensus was accepted.
