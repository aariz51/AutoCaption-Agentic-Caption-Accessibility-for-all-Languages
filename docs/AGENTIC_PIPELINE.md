# AutoCaption — Agentic Caption Pipeline

This document describes the multi-layer ("agentic") pipeline that turns a
multilingual video into perfectly-timed captions in any target language.

## The problem it solves

Older versions cut audio into fixed ~10s pieces at **raw byte boundaries**.
That sliced through the middle of words, so Whisper on a chunk that started
mid-sentence often returned nothing — and a single failed chunk silently
dropped ~10 seconds of captions. There was no verification that the whole
video had actually been covered.

The new pipeline is **coverage-first**: it detects where speech actually is,
transcribes complete utterances, then *verifies* that every speech region got
a caption and re-transcribes anything that was missed.

## The layers

Each layer is an independent, inspectable stage. Layers 1–8 run **client-side**
(browser) because Vercel caps request bodies at 4.5 MB and raw audio is far
larger; only small base64 clips are proxied to the server for the actual
model calls. Layers 9–10 run server-side.

| # | Layer | Where | Responsibility |
|---|-------|-------|----------------|
| 1 | **Audio Decode & Normalize** | client | Decode the video's audio to 16 kHz mono PCM. |
| 2 | **Voice Activity Detection (VAD)** | client | Build an energy envelope; find real *speech regions* and the silences between them. This is the ground truth for "where should there be captions". |
| 3 | **Silence-Aware Segmentation** | client | Plan transcription windows (~24 s) that cut **only at silences**, with a short overlap so no boundary word is lost. Falls back to uniform windows if VAD finds nothing. |
| 4 | **Parallel Transcription Agents** | client → `/api/whisper` | Transcribe each window with `openai/whisper-large-v3-turbo` first for strong low-cost throughput, falling back to full `openai/whisper-large-v3` if needed, using `verbose_json` with word+segment timestamps. Each window is transcribed in its **original spoken language**, auto-detected per window. 3× retry with backoff, N windows in parallel. |
| 5 | **Merge & Dedup** | client | Stitch all windows onto one timeline and remove duplicate segments created by the overlaps. |
| 6 | **Coverage / Gap Recovery** | client → `/api/whisper` | Compare captions against the VAD speech regions. Any speech region left uncovered (gap > threshold) is re-transcribed as a targeted clip and merged back. Repeats up to 2 passes. **This is what fixes the missing-caption bug.** |
| 7 | **Timestamp Sanitation** | client | Sort, de-overlap, clamp to `[0, duration]`, enforce a minimum caption length, keep captions ≤ 5 words. |
| 8 | **Language Consolidation** | client | Attach the detected source language to every caption and collapse them into contiguous language spans (used for translation hints & debugging). |
| 9 | **Translation Agent** | server `/api/translate` | Translate every segment to the target language in batches, **preserving timestamps exactly**, with a source-language-agnostic prompt and 2× retry. |
| 10 | **Translation Verification & QA** | server `/api/translate` | Guarantee one output line per input line, correct script (e.g. Latin-only for Roman Urdu), and fill any dropped line from a safe fallback. Report coverage stats to the UI. |

### Verification agents (added on top of the base pipeline)

These run inside the client orchestrator (Layers 11–13) and exist purely to
**verify the output is correct** and repair or flag it when it isn't:

| # | Layer | Responsibility |
|---|-------|----------------|
| 11 | **Hallucination / Repetition verifier** | Whisper loops on silence/music (e.g. "you you you", a phrase repeated many times). Collapses consecutive identical captions and reports how many were removed. |
| 12 | **Silence false-positive verifier** | Cross-checks every caption against the VAD speech map and drops captions that fall entirely in silence with no nearby speech — the classic Whisper hallucination-over-noise. |
| 13 | **Final integrity verifier** | An independent audit of the finished track: ordering, overlaps, in-bounds timestamps, empty text, and implausible speech rates (>9 words/sec). Emits a pass/fail report plus a human-readable list of any residual issues, surfaced to the UI as warnings. |

Together with the earlier Coverage (6), Timestamp Sanitation (7), and Translation
QA (10) stages, the pipeline now has **six** distinct checking stages guarding the
result — coverage, repetition, silence, integrity, timestamp sanity, and
translation faithfulness.

### Parallel track — Semantic Understanding & Fidelity (Layers 14–16)

This second track runs **alongside** the main pipeline (not after it), so it adds
almost no wall-clock time. Its job is to understand what the video actually
*means* and then confirm the finished captions preserve that meaning in the
target language.

```
Transcription (L4) ─┬─► Agent A · Comprehension (L14)  ─┐  (parallel)
                    └─► Translation (L9)                │
                                     └──────────────────┴─► Agent B · Semantic
                                                            Fidelity (L15)
                                                                  │
                                                                  ▼
                                                        Agent C · Context-Aware
                                                            Repair (L16)
```

| # | Layer | Model (Balanced tier) | Responsibility |
|---|-------|------------------------|----------------|
| 14 | **Global Comprehension** | `google/gemini-2.5-flash` → `google/gemini-2.5-pro` fallback | Reads the full source-language transcript and produces a *video context document*: summary, domain, register, named entities, and a **glossary** of the key/technical/ambiguous terms actually spoken **with their meaning** and preferred rendering. Runs in parallel with translation. |
| 15 | **Semantic Fidelity Verifier** | `google/gemini-2.5-flash` | For every `source → caption` pair, uses the L14 context/glossary to judge whether the caption (a) faithfully preserves the source meaning and (b) is genuinely meaningful in the target language (not garbled/wrong-language/broken transliteration). |
| 16 | **Context-Aware Repair** | `google/gemini-2.5-flash` | Re-translates only the captions L15 flagged, injecting the summary + glossary so domain terms come out right. Timestamps are never touched; for Roman Urdu, corrections are re-checked for Latin-script correctness. |

The context document is also stored with the project (history metadata), and the
number of captions the semantic pass corrected is surfaced to the UI. Every stage
degrades gracefully — if any semantic call fails, the pipeline keeps the original
translated captions and simply skips the enhancement.

## Coverage guarantee

The key invariant: **every VAD speech region ends up covered by at least one
caption.** Layer 6 enforces it by construction — it keeps recovering missed
regions until either coverage is complete or the retry budget is spent, then
reports the final coverage percentage. Uncovered speech can therefore never be
silently dropped the way it was before.

## Multilingual handling

Whisper detects the spoken language *per window* (Layer 4), so a video that is
English for 3 min, then Arabic, then Spanish produces captions each tagged with
their real source language (Layer 8). Translation (Layer 9) is intentionally
source-agnostic: it converts whatever the source text is — Arabic, Spanish,
English — into the single target language the user picked, without touching the
timestamps. The result is one uniform caption track in the requested language.
