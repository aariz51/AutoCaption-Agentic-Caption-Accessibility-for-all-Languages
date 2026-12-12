# 07 — Real-video coverage verification and handoff

**What to build:** Demonstrate that the refined pipeline remains complete and synchronized on adversarial fixtures, live multilingual samples, and Aariz's 60–90 second retest without changing the published baseline.

**Blocked by:** 06 — Word-aware coverage recovery.

**Status:** completed-with-manual-correction

- [x] Deterministic sparse-window and repeated-speech regressions pass.
- [x] Existing wording, translation, timing, and repair tests remain green.
- [x] Live 90-second repeated-speech provider evaluation passes with bounded captions and at least 90% coverage.
- [x] Live English, Hindi, Arabic, Urdu, and Roman Urdu transformation evaluations pass.
- [x] Typecheck, lint, production build, and browser verification pass.
- [x] The editor shows measured speech coverage and warning state beside the caption count, including after session restore.
- [x] Original tracked state and remote baseline remain unchanged.
- [x] Aariz receives a focused retest procedure for the previously failing 60–90 second case.
- [x] Aariz's exact 103.8-second WhatsApp video was run end to end in Roman Urdu and independently transcribed for comparison.
- [x] Cross-script Hindustani consensus and repetitive-anchor fallback regressions were added and pass.
- [x] The automatic run reached 96% measured speech coverage, but was rejected because several phrases remained reordered or incomplete.
- [x] A corrected 27-cue Roman Urdu SRT and plain transcript were produced as the publishable handoff.
