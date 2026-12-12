# 04 — Use the source-first flow in the product

**What to build:** Make the existing upload-to-editor workflow generate captions only through the new source-first transcription and timestamp-immutable target transformation.

**Blocked by:** 03 — Transform text without changing the timeline.

**Status:** complete

- [x] The generation path no longer calls comprehension, consensus, semantic verification, or repair.
- [x] Existing upload, progress, editor, session, and export behavior remains usable.
- [x] User-facing diagnostics identify transcription provider and any explicit failure.
- [x] Existing caption playback remains locked to the presented media time.
