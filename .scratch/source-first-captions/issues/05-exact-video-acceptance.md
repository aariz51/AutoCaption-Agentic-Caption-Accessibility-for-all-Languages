# 05 — Prove accuracy on the exact WhatsApp video

**What to build:** Demonstrate the complete Roman Urdu workflow on Aariz's 103.8-second WhatsApp video using human-reviewed wording and real audio timing as the acceptance evidence.

**Blocked by:** 04 — Use the source-first flow in the product.

**Status:** complete-with-provider-wording-follow-up

- [x] The exact video completes in the browser workflow.
- [x] The resulting generated and human-reviewed Roman Urdu tracks are captured as reviewable artifacts.
- [x] Wording is compared against the human-reviewed reference rather than model confidence.
- [x] Cue timing is checked at the beginning, language or pace transitions, middle, and ending.
- [x] Full tests, typecheck, lint, export behavior, and original-repository preservation are verified.

Follow-up: run the preferred ElevenLabs Scribe v2 path with a configured `ELEVENLABS_API_KEY` to improve the fallback provider's domain-term errors. Blocked — no credentials in this working copy. Steps recorded in `../test-handoff.md`; `ELEVENLABS_API_KEY` is now documented in `.env.local.example`.
