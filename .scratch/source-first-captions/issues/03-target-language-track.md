# 03 — Transform text without changing the timeline

**What to build:** Convert every validated source caption into the selected target language, including Roman Urdu, while preserving stable caption identity and exact source timing.

**Blocked by:** 02 — Build readable captions from timed source words.

**Status:** complete — live acceptance evidence in `artifacts/mixed-language-roman-urdu-acceptance.md`

- [x] Mixed Hindi, English, German, Arabic, and Urdu source captions produce the requested target language.
- [x] Roman Urdu output uses readable Latin script and preserves natural technical terms.
- [x] Every target index, start, and end equals its source counterpart literally.
- [x] Missing or malformed items are retried individually and never poison valid items.
- [x] Final failure is explicit rather than returning a mixed or untranslated track as complete.
