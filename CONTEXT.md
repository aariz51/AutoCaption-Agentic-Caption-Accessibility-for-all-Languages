# Auto Caption Domain

## Purpose

Auto Caption converts uploaded video speech into an editable caption track, then renders that track in the user's selected language without changing its timing.

## Vocabulary

- **Speech region**: a time range in which voice activity detection found likely speech.
- **Anchor transcript**: the transcription result that carries provider word timestamps. Its timing is authoritative unless structural validation rejects it.
- **Candidate transcript**: an independent transcription optimized for wording accuracy. It has no authority to change the spoken language or timeline.
- **Consensus transcript**: candidate wording accepted only when deterministic language, script, coverage, and alignment checks prove it belongs to the same speech as the anchor transcript. Otherwise it is the anchor transcript unchanged.
- **Caption track**: ordered, non-empty captions with stable indices and bounded, non-overlapping start/end times.
- **Source caption**: caption text representing what was spoken before target-language transformation.
- **Target caption**: the source caption translated or transliterated into the selected language while retaining the same index and timestamps.
- **Coverage**: the proportion of detected speech regions overlapped by the caption track.
- **Timestamp fidelity**: preservation of provider word timing through grouping, window stitching, translation, editing, and export.
- **Integrity warning**: an explicit diagnostic when coverage, ordering, timing, or model agreement cannot be proven.

## Invariants

1. A candidate transcript must never silently translate the anchor transcript into another language.
2. Target-language transformation must preserve caption count, order, indices, and timestamps.
3. Captions must be non-empty, ordered, within media duration, and non-overlapping.
4. Overlapping transcription windows must not duplicate spoken words.
5. Model or verifier failure must degrade to the last validated caption track, never fabricated text.
6. Quality claims require evaluation against independent ground truth; model confidence alone is not evidence.
