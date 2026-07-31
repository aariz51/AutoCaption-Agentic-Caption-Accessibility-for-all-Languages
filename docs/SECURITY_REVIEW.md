# Security Review — AutoCaption

Scope: auth, API routes, payments/entitlements, secret handling, export gating.
Date of this pass: reflects the codebase at the time of the export-paywall work.

## 🔴 Critical — fixed

### 1. `/api/config` leaked the OpenRouter API key to the browser
`GET /api/config` returned `{ openRouterKey: process.env.OPENROUTER_API_KEY }`
to any authenticated user. Anyone signed in could read the key from the network
tab and spend the account's OpenRouter balance directly. It was also dead code —
transcription goes through the server-side `/api/whisper` proxy.
**Fix:** route deleted. All model calls stay server-side; the key is never sent
to the client.

### 2. Exports had no server-side enforcement
Every export (burned-in video, SRT, VTT, text) was produced entirely
client-side; `/api/export` existed but was never called, and the only "gate"
was a `confirm()` dialog. A user could export unlimited videos, and trivially so
via devtools. Free-export counting also silently failed because it wrote to the
`subscriptions` table with the user-context client, which RLS blocks.
**Fix:** all export paths now pass through a server entitlement gate
(`authorizeExport`) before anything is produced (see "Export entitlement" below).

## Export entitlement model (current)

Policy: **no free exports.** Enforced server-side.

- **free plan** → blocked. Clicking Export opens the paywall.
- **pro / business (active|trialing)** → unlimited exports.
- **one-time credits** (`paid_exports`) → each export atomically consumes one.

Server pieces:
- `lib/subscription.ts` — `checkExportEntitlement`, `consumePaidExport`
  (atomic conditional update via the **service-role** admin client, since RLS
  only lets the service role mutate `subscriptions`), and `authorizeExport`
  (check + consume in one call).
- `POST /api/export/authorize` — gate for the **video** export. Returns 402 when
  not entitled; the client must receive 200 before it renders.
- `POST /api/export` — gate + server-side generation for **SRT/VTT/text**.
- `GET /api/subscription` — read-only plan/entitlement for rendering the UI
  (never used for enforcement).

Client: `caption/page.tsx` calls the gate first and shows `PaywallModal` on 402;
the Stripe checkout in the modal upgrades the user, and `?payment=success`
refreshes entitlement.

## ✅ Server-side video rendering — implemented (bypass-proof export)

The burned-in video is now rendered **entirely on the server**, gated by
subscription — the browser never produces the paid artifact:

1. Client gets a cheap `POST /api/export/authorize` pre-check (no credit
   consumed) — 402 → paywall, so free users never even upload.
2. Client uploads the source video to its own Supabase Storage folder
   (`{userId}/export-src/...`; path is server-validated to belong to the user).
3. `POST /api/export/render` (Node runtime, `maxDuration=300`) runs the real
   gate (`authorizeExport` → checks entitlement **and** consumes a one-time
   credit), downloads the source with the service-role client, burns an ASS
   subtitle track with **ffmpeg** (`ffmpeg-static`, portable across Vercel /
   Docker / local; bundled via `outputFileTracingIncludes`), uploads the result,
   and returns a **short-lived signed URL** (1 h). The source upload is deleted.
4. Client downloads the finished MP4 from the signed URL.

Because the caption burn happens server-side behind the entitlement check, a
user cannot obtain the captioned video via devtools/console — verified: free
users receive **402** at `/api/export/render` before any rendering runs; paid
users get a valid server-rendered MP4.

Constraints / notes:
- Source uploads are limited to **50 MB** (Supabase per-file limit); larger
  clips are rejected with a clear message rather than falling back to an
  unprotected client render.
- Server export currently uses a clean **standard** caption style (bold white,
  black outline, bottom-centre). Per-preset styling in the server render is a
  possible enhancement; the in-editor preview still reflects the chosen preset.
- The old client-side renderer (`lib/video-export.ts`) is no longer used by the
  export flow.

## ✅ Reviewed — OK

- **Stripe webhook** verifies signatures with the SDK (`constructEvent`) and uses
  the service-role client. Falls back to unverified parsing only when
  `STRIPE_WEBHOOK_SECRET` is unset — ensure it is set in production.
- **Checkout** validates the `priceId` against a known allow-list
  (`isValidPriceId`) so arbitrary prices can't be passed.
- **All API routes** (`whisper`, `translate`, `comprehend`, `verify-semantics`,
  `export*`, `subscription`, `stripe/checkout`) require an authenticated user.
- **Subscriptions RLS**: users may read only their own row; only the service role
  can write. Entitlement writes correctly use the admin client.
- **Secrets**: no secret is exposed to the client after removing `/api/config`.
  `NEXT_PUBLIC_*` values are the anon key + publishable Stripe key (safe by
  design).

## Recommended follow-ups (not blocking)

1. **Rate-limit** the model routes (`whisper`, `comprehend`, `verify-semantics`)
   per user — they are auth-gated but still cost money per call.
3. Set `STRIPE_WEBHOOK_SECRET` in every environment (drop the unverified
   fallback in production).
4. Reconcile the `business` plan: it exists in the schema/entitlement checks but
   there is no `business` product in `stripe-config.ts` yet.
5. Remove the unused client `CaptionExporter` component (dead export path).
