# Coverage Integrity Grill

## Confirmed Decisions

1. **What failed for the user?** Long portions of active speech sometimes showed no new caption while a single word remained visible.
2. **Can the current temporal coverage score detect it?** No. It treats the full start/end rectangle of one sparse caption as covered speech.
3. **Can repetition cleanup create the same symptom?** Yes. It merges identical non-overlapping captions and extends the first caption across the whole run.
4. **What is authoritative evidence of speech?** VAD speech regions, bounded by decoded audio duration.
5. **What is authoritative evidence of words?** Validated provider text and word/segment timestamps; caption duration alone is not evidence of word coverage.
6. **How long may one displayed word remain?** A normal caption may have reading room, but one word must never claim a long active-speech interval. Duration is bounded by word count.
7. **Should repeated spoken words be preserved?** Yes. Identical non-overlapping captions can represent real repeated speech and must not be collapsed.
8. **Which duplicates should be removed?** Overlap-created duplicates only, using both timing and token evidence.
9. **How should sparse output recover?** Convert implausibly long caption spans back into uncovered speech, then retry in smaller windows.
10. **Why smaller windows?** They reduce the chance that a weak provider response collapses a long utterance and isolate difficult audio.
11. **How many recovery attempts?** Bounded passes, with smaller windows and existing provider fallback; never an unbounded loop.
12. **What happens if recovery still fails?** Return an explicit coverage-integrity error instead of presenting a misleading completed track.
13. **Should all videos pay the extra model cost?** No. Additional calls happen only for detected uncovered or under-transcribed speech.
14. **What about silence?** VAD silence stays uncaptioned and is not counted as missing coverage.
15. **What about no-VAD fallback?** Long sparse caption durations are still bounded; structural warnings remain, but hard speech-coverage claims require usable VAD.
16. **What is the test seam?** The public `clientTranscribe` result, with mocked API responses and independently known 60–90 second speech regions.
17. **What must remain unchanged?** Translation identity/timestamps, agentic layers, editor/export behavior, the original Caption AI folder, and the public baseline.
18. **What is the release gate?** Deterministic adversarial tests, live multilingual evaluation, production build, browser verification, then Aariz's real-video retest.

These technical decisions follow Aariz's standing instruction to choose the engineering details while optimizing for exact words, complete speech coverage, and accurate timestamps.
