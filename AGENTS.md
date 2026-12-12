# Repository Instructions

## Agent skills

### Issue tracker

Accuracy work is tracked as local Markdown under `.scratch/` until Aariz approves a push. See `docs/agents/issue-tracker.md`.

### Domain docs

This repository uses a single-context domain model in `CONTEXT.md`, with architectural decisions under `docs/adr/`. See `docs/agents/domain.md`.

## Git safety

- Work on `main`.
- Do not push caption-accuracy changes until Aariz has tested and approved them.
- Commits and pushes must be authored only as `aariz51` with `214028637+aariz51@users.noreply.github.com`.
- Never add API keys, service-role keys, local environment files, or Supabase CLI link state.
