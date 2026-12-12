# Mixed-language Roman Urdu acceptance

Closes the two live-language items in
`.scratch/source-first-captions/issues/03-target-language-track.md`.

## Run

- Model: `google/gemini-2.5-flash` (primary target-language model)
- Provider: OpenRouter, `temperature: 0`
- Harness: `.scratch/roman-urdu-wording-eval.test.ts`
- Command:
  `set -a; . ./.env; set +a; RUN_LIVE_TRANSLATION_EVAL=1 npx vitest run .scratch/roman-urdu-wording-eval`
- Result: `complete=true`, `invalidIds=[]`

## Wording

| # | Source language | Source | Roman Urdu output |
| --- | --- | --- | --- |
| 1 | English + Arabic greeting | Assalamu alaikum, this is a demo | ASSALAMU ALAIKUM, YEH EK DEMO HAI |
| 2 | Hindi | आज हम कैप्शन के बारे में बात करेंगे | AAJ HUM CAPTION KE BAARE MEIN BAAT KARENGE |
| 3 | Urdu script | آپ کیسے ہیں اور کیا حال ہے | AAP KAISE HAIN AUR KYA HAAL HAI |
| 4 | Arabic (Quranic) | بسم الله الرحمن الرحيم | BISMILLAHIR RAHMANIR RAHEEM |
| 5 | German | Das ist sehr wichtig für uns | YEH HAMARE LIYE BOHAT ZAROORI HAI |
| 6 | English + technical | The bifacial girder weighs 200 kilograms | BIFACIAL GIRDER KA WAZAN 200 KILOGRAM HAI |
| 7 | English + brand | Subscribe to my YouTube channel | MERE YOUTUBE CHANNEL KO SUBSCRIBE KARO |

## Findings

- All five named source languages produced Roman Urdu. German (#5) was
  translated for meaning rather than transliterated, which is correct.
- Arabic (#4) was phonetically transliterated rather than translated for
  meaning, which is the intended behavior for Quranic text.
- Technical terms survived: `BIFACIAL`, `GIRDER`, `KILOGRAM`, `CAPTION`, and the
  `YOUTUBE` brand were all preserved rather than forced into Urdu equivalents.
- Every `index`, `start`, and `end` matched its source caption exactly. No drift.

## Consequence for the exact-video follow-up

`1783030101770-acceptance.md` recorded `BIFACIAL` → `FISCHL` and `GIRDER` →
`GUTTER` on the WhatsApp video. Row 6 above shows the translation layer keeps
both terms intact when it receives them correctly. That localizes those errors
to **source transcription**, not target transformation, and confirms the
remaining fix is the ElevenLabs Scribe v2 path rather than any prompt change.
