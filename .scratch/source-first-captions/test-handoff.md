# Source-First Pipeline Test Handoff

**Local app:** http://localhost:3210/caption

**Published baseline:** `a7cb75a2219e338c0e64cc739d47a3816049f043`

**Pipeline changes:** local and uncommitted; nothing after the baseline has been
pushed or deployed.

## Credentials

`.env` holds `OPENROUTER_API_KEY`, the three Supabase values, and `CRON_SECRET`,
reusing the original Caption AI project. `.env` is gitignored. Stripe keys are
deliberately absent — `next build` succeeds without them because every Stripe
client is lazily constructed.

Vitest does not read `.env` on its own. Prefix live runs with:

```
set -a; . ./.env; set +a
```

`ELEVENLABS_API_KEY` is still unset, which is the one remaining blocker below.

## Closed acceptance items

### 03 — Target-language track, live language behavior — DONE

Both live-language boxes are closed. A five-language source track (English,
Hindi, Urdu script, Quranic Arabic, German) produced correct Roman Urdu with
technical terms and brands intact and zero timing drift. Evidence and the exact
command are in `artifacts/mixed-language-roman-urdu-acceptance.md`; the harness
is `.scratch/roman-urdu-wording-eval.test.ts`.

That run also localized the WhatsApp video's `BIFACIAL` / `GIRDER` errors to
source transcription rather than translation — the translation layer preserves
both terms when it receives them correctly.

## Open acceptance items

### 05 — ElevenLabs Scribe v2 acceptance

The 103.8-second WhatsApp video acceptance ran on the
`openrouter/whisper-large-v3` fallback. That fallback misheard domain terms:
`BIFACIAL` → `FISCHL`, `GIRDER` → `GUTTER`, `F-78, FAZAIA` → `F78F, FUZAIYA`.

Those are source *transcription* errors, not synchronization errors — cue timing
checked out at the beginning, middle, late section, and ending. Scribe v2 is
implemented and preferred whenever `ELEVENLABS_API_KEY` is set, but has never
run against real audio here.

To close: set `ELEVENLABS_API_KEY`, re-run the same video through the browser
workflow, confirm the diagnostics report `provider=elevenlabs/scribe-v2`, and
compare wording against `artifacts/1783030101770-roman-urdu-corrected.txt`.

## What to record

- The provider string shown in diagnostics, to prove which path actually ran.
- Every wrong word, with expected wording and its timestamp.
- Whether the domain terms above are now correct under Scribe v2.
- Whether Roman Urdu stayed readable Latin script.
- Cue timing at the beginning, at each language change, and at the ending.

## Note on domain vocabulary

If Scribe v2 still misses `BIFACIAL` / `GIRDER` / `FAZAIA`, resist hardcoding a
vocabulary list for this one video. That would overfit the demo rather than
improve the product, and the hackathon claim is general multilingual accuracy. A
user-supplied glossary field would be the honest version of that feature.
