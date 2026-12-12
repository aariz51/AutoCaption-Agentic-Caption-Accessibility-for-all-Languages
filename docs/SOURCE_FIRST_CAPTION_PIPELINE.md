# Source-First Caption Pipeline

AutoCaption uses one timed source transcript as the immutable foundation for
every target-language caption track.

## Contract

1. Decode the video's audio and identify speech regions.
2. Send silence-aligned, overlapping audio windows to one timestamp-capable
   source transcription provider.
3. Keep the provider's literal words and word timestamps. A response without
   usable timestamps fails; plain text is never spread across a time window.
4. Remove request-window overlap by matching repeated word sequences. Retained
   words keep their provider timestamps.
5. Group source words at punctuation, pauses, and a five-word display limit.
   Caption start and end are the first and last word timestamps.
6. Transform only `{id, text}` into the selected target language. The model
   never receives or returns timeline data.
7. Rebuild the target track by copying `index`, `start`, and `end` from the
   source captions. Invalid or wrong-script IDs are retried individually; an
   unresolved item fails the request instead of silently falling back.
8. Preview, edit, save, and export the resulting track against the original
   video at playback rate `1`.

## Providers

`ELEVENLABS_API_KEY` enables ElevenLabs Scribe v2 as the preferred multilingual
word-timestamp provider. `OPENROUTER_API_KEY` enables the timestamped
`openai/whisper-large-v3` fallback and the target-language transformation.

## Invariants

- One provider owns source wording and source timing for a request.
- A second model cannot rewrite or project wording onto another clock.
- Target-language transformation cannot alter caption identity or timing.
- Overlap removal never calculates a replacement timestamp.
- Material uncovered speech fails explicitly after bounded recovery.
