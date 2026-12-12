# Caption Accuracy and Timestamp Fidelity

**Status:** refined-locally-awaiting-real-video-retest

## Problem Statement

Creators receive captions that are generally useful but can contain misheard words, translated text in the wrong stage, duplicated boundary words, and timestamps that do not follow speech closely enough. These errors are especially damaging for Roman Urdu, code-switched speech, proper nouns, technical vocabulary, and Indic or Arabic scripts. A successful result must improve wording without allowing a second AI model to translate, rewrite, or retime speech silently.

Real-video testing exposed a second failure class: a transcription window can return one sparse word or phrase with an implausibly long timestamp. The existing coverage calculation then mistakes that rectangle for complete speech coverage, while repetition cleanup can extend identical sparse captions across even more of the timeline. The result looks finished structurally but leaves active speech without changing captions.

## Solution

Generate each source caption track through guarded agent consensus. A timestamp-capable transcription agent provides the anchor transcript. An independent high-accuracy agent proposes candidate wording. Deterministic script, language, token-count, and sequence-alignment gates accept only compatible corrections and align them to anchor word times. The client then stitches windows, removes overlap duplicates, recovers uncovered speech, and verifies timeline integrity. Translation or transliteration happens only after the source track is validated and must preserve every timestamp and index.

Coverage integrity must also be word-aware. Implausibly long sparse captions are bounded by their word count rather than trusted as full speech coverage. Non-overlapping repeated words remain separate. Any newly exposed speech is retried in smaller windows, and an unresolved long speech gap fails explicitly instead of being presented as a completed track.

The existing upload, language-selection, editor, and export workflow remains intact. Improvements stay local until Aariz tests them.

## User Stories

1. As a creator, I want captions to contain the words that were actually spoken, so that I do not have to rewrite every segment.
2. As a Roman Urdu creator, I want Urdu speech rendered as readable Latin-script Roman Urdu when selected, so that my audience can read it naturally.
3. As a multilingual creator, I want code-switched speech understood without silently converting the source transcript to English.
4. As an Indic-language creator, I want source words preserved in their detected native script before translation, so that translation starts from faithful text.
5. As an Arabic-language creator, I want diacritic and spelling variants handled without changing the sentence meaning.
6. As a creator using product names, I want proper nouns and technical terms corrected from context without replacing unrelated real words.
7. As a viewer, I want each caption to appear when its words are spoken, so that captions feel synchronized.
8. As an editor, I want captions ordered and non-overlapping, so that playback and export remain stable.
9. As a creator with long videos, I want window boundaries to avoid repeated or dropped words, so that chunking is invisible.
10. As a creator with pauses, I want captions absent during silence, so that model hallucinations are not displayed.
11. As a creator with short speech bursts, I want missed speech recovered even when the burst is shorter than two seconds.
12. As a creator selecting a target language, I want translation to retain the source caption count and timing, so that synchronization is never lost.
13. As a creator, I want a failed quality agent to fall back to validated anchor words, so that failure cannot make captions worse.
14. As a creator, I want incompatible candidate script or language rejected, so that a transcript agent cannot silently translate my speech.
15. As a creator, I want deterministic processing at temperature zero, so that reruns are reasonably stable.
16. As a judge, I want visible coverage, model-agreement, recovery, and warning evidence, so that the agentic pipeline is verifiable.
17. As a developer, I want regression tests at caption-track boundaries, so that internal refactors do not alter user-visible behavior.
18. As a developer, I want synthetic ground-truth fixtures for multiple scripts, so that accuracy changes are measured rather than guessed.
19. As a developer, I want live provider evaluations separated from deterministic tests, so that routine tests are fast and reliable.
20. As Aariz, I want all accuracy changes held locally until I test them, so that the public baseline remains recoverable.
21. As a viewer, I want a one-word caption to disappear after a reasonable reading interval, so that stale text cannot cover ongoing speech.
22. As a creator, I want temporal coverage to reflect plausible word coverage, so that a sparse provider segment cannot hide missing transcription.
23. As a speaker who repeats a word, I want each non-overlapping spoken instance preserved, so that repetition cleanup does not erase real speech.
24. As a creator, I want under-transcribed speech retried in shorter windows, so that difficult portions receive another independent attempt.
25. As a creator, I want an explicit incomplete-coverage error after bounded recovery fails, so that I never export a misleadingly incomplete track.

## Implementation Decisions

- Keep the existing browser upload, language selector, editor, and export behavior.
- Use a timestamp-capable OpenAI Whisper model as the anchor transcription agent.
- Use GPT-4o Transcribe as the independent wording candidate, with a lower-cost fallback only when needed.
- Call anchor and candidate agents concurrently for each transcription window.
- Never accept candidate wording solely because a model says it is better.
- Require compatible dominant scripts, plausible token-count ratio, sufficient monotonic alignment, and unchanged speech coverage before candidate words are accepted.
- Align accepted candidate tokens onto anchor word timestamps; candidate output cannot create arbitrary timing.
- Use punctuation-aware caption grouping with bounded words and duration.
- Keep window overlap, but stitch repeated boundary tokens using text and timing evidence instead of caption-box similarity alone.
- Lower recovery sensitivity enough to catch short speech bursts while preventing noise-only retries.
- Run global comprehension on the validated source track and use its glossary as constrained context.
- Treat translation as a separate transformation that cannot alter caption identity or timing.
- Reject malformed, missing, duplicated, or reordered translation items and fall back per caption.
- Preserve the last validated caption at every failure boundary and emit diagnostics.
- Bound caption display duration using word count before computing speech coverage.
- Never merge identical captions solely because they are consecutive; deduplication requires overlapping timeline evidence.
- Split uncovered speech into short recovery windows with overlap, including gaps longer than a normal transcription window.
- Reject final tracks with a material unresolved active-speech gap instead of silently returning success.
- Do not push or publish these improvements before Aariz's manual test.

## Testing Decisions

- The server transcription-service seam verifies guarded consensus while mocking only the external OpenRouter HTTP boundary.
- The `clientTranscribe` seam verifies the final source caption track from a WAV blob, mocked transcription responses, and known speech regions.
- The target-language reconciliation seam verifies text transformation while asserting literal known timestamps, indices, order, and fallback behavior.
- Tests assert external behavior and independent known literals, not private helper calls or self-derived expected values.
- Each behavior is implemented through one red test followed by the minimum green implementation.
- Deterministic tests cover Latin, Devanagari, Arabic, and mixed-language examples.
- A separate opt-in live evaluation uses generated audio with known transcripts and records wording/timing metrics without running in normal CI.
- An adversarial 60–90 second fixture returns one long single-word segment per initial window and proves the public seam recovers a dense, bounded caption track.
- A repeated-word fixture proves non-overlapping speech instances remain separate while overlapping window duplicates are still removed.

## Out of Scope

- Claiming zero word error across every accent, microphone, language, and noise condition.
- Training or fine-tuning a proprietary speech model.
- Replacing the existing editor, export renderer, authentication, billing, or mobile application.
- Pushing changes, deploying a new production URL, or submitting the hackathon project before Aariz's test.

## Further Notes

The measurable target for deterministic fixtures is 100% invariant compliance. Live provider quality is reported with word or character error rate, script preservation, median boundary error where ground truth exists, and speech coverage. A live model result is evidence for a model choice, not a permanent guarantee.
