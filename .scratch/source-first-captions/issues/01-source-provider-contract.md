# 01 — Produce one trustworthy timed source track

**What to build:** Turn a multilingual audio window into the words actually spoken with provider-owned timestamps, without transcript consensus, semantic repair, or invented timing.

**Blocked by:** None — can start immediately.

**Status:** complete

- [x] A mixed-script provider fixture returns the literal expected source words and timestamps.
- [x] A response without word or segment timestamps fails explicitly.
- [x] No second model can rewrite or retime the source transcript.
- [x] Preferred and fallback provider identity is surfaced in diagnostics.
