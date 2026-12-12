## Problem Statement

Caption generation currently allows multiple model passes to rewrite, retime, and repair the same speech. On mixed-language and Roman Urdu videos this produces captions that may contain plausible words but do not match what was spoken or when it was spoken. A successful-looking result can therefore be materially wrong.

The product must handle a video whose speaker changes language at any point. It must first create a faithful source caption track using the words actually spoken and their real audio timestamps. Only after that track is valid may it translate or transliterate the text into the user's selected target language. Translation must never alter timing.

## Solution

Replace the multi-agent consensus and semantic-repair pipeline with a small source-first caption pipeline:

1. A single transcription provider returns source words with provider-owned word timestamps and automatic multilingual recognition.
2. Deterministic application code groups those timed words into readable source captions without inventing times.
3. A target-language transformation receives stable caption IDs and source text only.
4. The application rebuilds the target caption track from the validated source track, preserving every index, start time, and end time.
5. Any provider response without usable source word or segment timing fails explicitly. The product must never distribute plain text evenly across a video.

Accuracy has priority over latency and provider cost. ElevenLabs Scribe v2 is the preferred direct provider when configured because its API documents precise word timestamps, smart language detection, 90+ languages, and Indic-English code-switching. The existing OpenRouter transcription path remains a timed fallback while the preferred credential is absent.

## User Stories

1. As a creator, I want captions to contain only words actually spoken, so that the result does not require a complete rewrite.
2. As a multilingual creator, I want language changes inside one video recognized automatically, so that I do not need to split the video manually.
3. As a Hindi-English speaker, I want English terms retained in Latin script, so that code-switched speech remains natural.
4. As an Urdu speaker, I want Urdu source speech transcribed faithfully before transliteration, so that Roman Urdu starts from correct words.
5. As an Arabic speaker, I want Arabic source speech captured in its source form before target transformation, so that translation is not confused with transcription.
6. As a German speaker, I want German speech transcribed as German even when it follows another language, so that each utterance remains faithful.
7. As a viewer, I want each caption to appear when its words are spoken, so that reading and audio remain synchronized.
8. As a creator, I want genuine pauses preserved as gaps, so that stale captions do not remain over silence.
9. As a creator, I want captions grouped into readable phrases, so that subtitles are not one word at a time or dense paragraphs.
10. As a creator, I want grouping to use real word boundaries, so that phrase splitting cannot change timestamps arbitrarily.
11. As a Roman Urdu creator, I want Urdu script transliterated into readable Latin-script Roman Urdu, so that my audience can read it.
12. As a Roman Urdu creator, I want Hindi, English, German, and other source languages translated into Roman Urdu meaning, so that one selected target produces one consistent caption track.
13. As a creator, I want names, brands, units, and technical terms preserved where natural, so that domain-specific speech remains correct.
14. As a creator, I want target captions to retain source caption IDs, so that editing and export remain stable.
15. As a creator, I want target captions to retain source start and end times exactly, so that translation cannot introduce drift.
16. As a creator, I want a failed translation retried only for missing items, so that one malformed batch does not damage correct captions.
17. As a creator, I want generation to stop when trustworthy timestamps are unavailable, so that the app never presents fabricated timing as complete.
18. As a creator, I want provider failures explained clearly, so that I can retry rather than unknowingly publish bad captions.
19. As a developer, I want source transcription and target transformation tested at public boundaries, so that internal provider changes cannot alter user-visible invariants.
20. As a developer, I want a mixed-script fixture with literal expected words and timestamps, so that Hindi, English, German, and Arabic transitions remain covered.
21. As Aariz, I want the exact WhatsApp video compared with a human-reviewed transcript, so that completion is based on real output rather than structural tests alone.
22. As Aariz, I want changes kept in the hackathon copy until approved, so that the original Caption AI repository stays untouched.

## Implementation Decisions

- Remove transcript consensus, whole-video comprehension, semantic verification, and semantic repair from the generation path.
- Introduce one source transcription contract whose output contains timed source words, provider identity, detected language metadata, and diagnostics.
- Prefer ElevenLabs Scribe v2 when its server-side API key is configured.
- Use the existing OpenRouter credential only through a timed transcription fallback. Responses without word or segment timing are rejected.
- Do not use character-count projection, proportional text distribution, or LLM-generated timestamps.
- Keep deterministic silence-aware windowing and overlap deduplication only where required by request-size limits.
- Group timed words using punctuation, pause length, maximum words, and maximum display duration.
- Keep translation separate from transcription. Translation input contains stable IDs and text, never timestamps.
- Use a higher-accuracy target-language model before a cheaper fallback.
- Reconcile target output by stable ID and copy timing from source objects owned by the application.
- Retry malformed target items independently instead of replacing a whole batch with untranslated or partially translated text.
- Preserve the existing upload, editor, styling, session, and export workflow.
- Keep the real-time playback synchronization fix because it is independent from caption wording generation.

## Testing Decisions

- **Confirmed seam 1: audio to timed source caption track.** Test through the public source transcription service with recorded provider responses and literal expected words/timestamps.
- **Confirmed seam 2: source caption track to target caption track.** Test stable IDs, literal timestamps, mixed source scripts, Roman Urdu output, partial retry, and explicit failure.
- **Confirmed seam 3: exact-video acceptance.** Run the provided 103.8-second WhatsApp video through the authenticated browser workflow and compare normalized wording and cue timing with a human-reviewed reference.
- Tests assert user-visible behavior, not private helpers or call counts unless a provider contract itself is the public boundary.
- Every implementation slice follows red, green, then review. A failing regression must exist before its corresponding code change.
- Structural coverage percentages are diagnostics, not evidence of wording accuracy.

## Out of Scope

- Claiming zero word error for every accent, language, microphone, and noise condition.
- Speaker diarization UI.
- Live microphone transcription.
- Automatically publishing or pushing the repository.
- Replacing the existing video editor or export design.

## Further Notes

- The user's explicit priority is accuracy over speed and cost.
- Previously generated captions are not ground truth. The exact video requires a human-reviewed textual oracle and audio-derived provider timing.
- A missing preferred-provider credential must not silently select an untimed path.

