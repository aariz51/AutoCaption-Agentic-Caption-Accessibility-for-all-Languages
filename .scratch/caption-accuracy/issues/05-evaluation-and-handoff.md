# 05 — Multilingual evaluation and test handoff

**What to build:** Give Aariz a locally running, production-buildable caption app plus reproducible evidence showing wording, timing, script, coverage, fallback, and full-flow behavior before any push.

**Blocked by:** 02 — Reliable window stitching and recovery; 03 — Timestamp-preserving multilingual transformation; 04 — Context-safe wording repair.

**Status:** ready-for-user-test

- [x] Deterministic tests, typecheck, lint, and production build pass.
- [x] Opt-in live evaluation verifies representative Latin, Indic, Arabic, Urdu, and Roman Urdu transformation behavior.
- [x] Browser verification covers desktop/mobile rendering, upload and language controls, auth failure handling, and error-overlay checks; authenticated editor entry remains Aariz's test step.
- [x] The original Caption AI tracked state remains unchanged from its captured state.
- [x] The public GitHub baseline remains at the pre-improvement commit.
- [x] Aariz receives the local URL, test media, known limitations, and an explicit statement that nothing was pushed.
