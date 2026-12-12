# Domain Documentation

This is a single-context application.

Before changing caption generation, read:

- `CONTEXT.md` for the shared vocabulary and behavioral invariants.
- `docs/SOURCE_FIRST_CAPTION_PIPELINE.md` for the current processing contract.
- Relevant decisions under `docs/adr/` when present.

Use the domain terms exactly as defined in `CONTEXT.md` in tests, tickets, logs, and user-facing diagnostics. Surface any conflict with an existing decision instead of silently overriding it.
