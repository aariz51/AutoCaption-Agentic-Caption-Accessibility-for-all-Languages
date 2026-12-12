# Caption Accuracy Test Handoff

**Local app:** http://localhost:3210/caption

**Published baseline:** `a7cb75a2219e338c0e64cc739d47a3816049f043`

**Accuracy changes:** local and uncommitted; nothing after the baseline has been pushed or deployed.

## Focused Missing-Caption Retest

1. Use the same 60–90 second video that previously left a single word visible while the speaker continued.
2. Generate the same target language as before.
3. Scrub through both previously failing moments and note the exact timestamps.
4. Confirm that no one-word caption remains across a long speech interval; one word is now bounded to at most 1.8 seconds before sanitation against the next caption.
5. Confirm repeated spoken words remain separate when they occur at different times.
6. If the providers still cannot recover a detected-speech gap of at least 3 seconds, confirm the app shows an explicit measured coverage error instead of opening an incomplete editor track.
7. Record the final caption count and compare it with the earlier run. The prior authenticated server run produced 53 Roman Urdu captions for a roughly 102-second video.
8. Confirm the caption-list header shows the measured speech-coverage percentage. Hover it on desktop to read any structural warning details.

## Test Flow

1. Sign in with the account you use for AutoCaption.
2. Open the local caption generator and upload a short real video.
3. Test English, Roman Urdu, Hindi, and Arabic separately, plus one code-switched video.
4. Compare every caption word with the spoken audio and check the first and last word timing.
5. Edit or export once to confirm the existing editor and export flow still behaves normally.

## What to Record

- Video language, accent, duration, and target caption language.
- Any wrong word, with the exact expected wording and timestamp.
- Any caption that appears early, late, duplicates a boundary phrase, or misses short speech.
- Whether a proper noun, product name, or technical term was preserved.
- Whether Roman Urdu stayed readable Latin script and native-language outputs kept their intended script.

## Included Evaluation Media

- Browser test video: `/tmp/autocaption-eval-019fb7a9/autocaption-browser-test.mp4`
- Long-form repeated-speech fixture: `/tmp/autocaption-eval-019fb7a9/en-90s-repeated.wav`
- Synthetic source audio: `/tmp/autocaption-eval-019fb7a9/en.wav`, `hi.wav`, `ar.wav`, and `ru.wav`

The synthetic fixtures already passed live provider evaluation. Real recordings remain the approval gate because model quality varies with accent, microphone, background noise, and domain vocabulary.
