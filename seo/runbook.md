# AutoCaption daily SEO growth runbook

## Repository boundary

Run from `/Users/aarizazizrasheed/captions-ai-clone`.

- Website repo: current directory, remote `aariz51/auto-captions-website-`.
- Mobile app repo: `auto-caption-studio-app/`, remote `aariz51/auto-caption-studio-app`.
- Never include the nested mobile app in website diffs, staging, commits, or pushes.
- Preserve unrelated changes in both repositories.
- When the daily workflow creates or updates public SEO pages, blog pages, metadata, schema, sitemap, robots, or SEO planning files in the website repo, commit those website changes to `main` and push `main` to `aariz51/auto-captions-website-` after verification so Vercel can auto-deploy them.
- Do not commit or push unrelated website changes, private exports, screenshots, service-account keys, or anything from `auto-caption-studio-app/`.
- If a future task explicitly asks for local-only SEO work, follow that task-specific instruction instead.

## Blog content quality gate

Before creating or updating any blog page:

1. Verify the local `blader/humanizer` clone at `/Users/aarizazizrasheed/Documents/Codex/2026-07-02/find-fresh-public-leads-specifically-for/work/humanizer` is on the latest upstream `main` with `git fetch` or `git pull --ff-only`.
2. Read the current `SKILL.md` from that clone and apply it in file mode to every new or updated blog draft. The final blog copy must preserve facts, avoid fabricated claims, remove formulaic AI phrasing, and contain no em or en dashes in prose.
3. Check `seo/keyword-map.md`, `seo/content-calendar.md`, and the current route map before drafting. A repeated keyword is allowed only when the search intent and article angle are genuinely different from the existing canonical URL.
4. Do not publish duplicate outlines, thin templated pages, copied competitor phrasing, unsupported growth claims, or generic articles made only to hit a volume target.
5. Research up to 10 to 20 candidate blog ideas per daily run when useful, but publish only the pages that pass Search Console evidence, SERP intent, product-truth, humanizer, and uniqueness checks.

For SEO, GEO, AEO, and LLM visibility, prefer short answerable sections, clear product facts, descriptive internal links, visible FAQs when they help the reader, matching schema only when visible content exists, and `public/llms.txt` plus `public/llms-full.txt` coverage for important public guide URLs.

## Start of every run

1. Run `git status --short --branch` in the website root and the nested app repo.
2. Read `seo/strategy.md`, `seo/content-calendar.md`, `seo/performance-log.md`, and this file completely.
3. Inspect current routes, `src/app/sitemap.ts`, `src/app/robots.ts`, metadata, structured data, internal links, `public/llms.txt`, and `public/llms-full.txt` when present.
4. Run the mandatory CLI Search Console audit below for 7 days, 28 days, and 3 months before choosing any SEO action.

## Search Console setup

Keep the credential JSON outside Git. The `secrets/` directory is ignored.

Required environment values:

```dotenv
GOOGLE_APPLICATION_CREDENTIALS=./secrets/google-service-account.json
GSC_SITE_URL=sc-domain:autocaption.app
```

Current Cloud setup:

- Project: `auto-caption-studio`
- Service account: `seo-automation@auto-caption-studio.iam.gserviceaccount.com`
- Local key path: `./secrets/google-service-account.json`
- Search Console permission: Full user on `sc-domain:autocaption.app`
- Local `gcloud` may need `CLOUDSDK_PYTHON=/opt/homebrew/bin/python3.11` if the bundled Python fails to load.

Cloud setup, if this ever needs to be recreated:

```bash
CLOUDSDK_PYTHON=/opt/homebrew/bin/python3.11 gcloud config set project auto-caption-studio
gcloud services enable searchconsole.googleapis.com
gcloud iam service-accounts create seo-automation --display-name="SEO Automation"
gcloud iam service-accounts keys create ./secrets/google-service-account.json \
  --iam-account=seo-automation@auto-caption-studio.iam.gserviceaccount.com
```

Add the resulting service-account email as a full user or owner of `sc-domain:autocaption.app` in Google Search Console. The Indexing API is not needed for ordinary web-page indexing and must not be treated as a substitute for sitemaps or URL Inspection.

## Daily data commands

```bash
npm run gsc:health
npm run gsc:submit
npm run gsc:inspect
npm run gsc:query -- --preset 7d
npm run gsc:query -- --preset 28d
npm run gsc:query -- --preset 3m
npm run seo:audit
```

The GSC script prints JSON. It does not write private query data into the repository.

## Mandatory CLI Search Console audit

Every daily automation run must verify Search Console through the CLI before making content, metadata, schema, internal-link, sitemap, or robots changes. Do not rely on browser screenshots or public rank checks as a substitute for Search Console data.

Required baseline pulls:

```bash
npm run gsc:query -- --preset 7d --dimensions query,page
npm run gsc:query -- --preset 28d --dimensions query,page
npm run gsc:query -- --preset 3m --dimensions query,page
npm run gsc:query -- --preset 7d --dimensions page
npm run gsc:query -- --preset 28d --dimensions page
npm run gsc:query -- --preset 7d --dimensions country
npm run gsc:query -- --preset 7d --dimensions device
```

Use additional CLI slices when narrowing an opportunity:

```bash
npm run gsc:query -- --preset 28d --dimensions query,country
npm run gsc:query -- --preset 28d --dimensions page,country
npm run gsc:query -- --preset 28d --dimensions page,device
```

The CLI connection is considered healthy only when the command returns JSON for `siteUrl: "sc-domain:autocaption.app"` with a date range and `rows` array. If any required pull fails, record the exact command, stderr/error text, credential path, and environment values present/missing in `seo/performance-log.md`; do not invent metrics or proceed as if GSC data was available. Browser access is only needed if the service account must be re-added or permissions must be repaired in Google Search Console.

Use `npm run gsc:health` when verifying whether CLI Search Console access is still configured. It checks that `.env.local` points to an existing ignored key file, confirms the authenticated account lists `sc-domain:autocaption.app`, runs a small Search Analytics page query, and reads the current sitemap/feed records without printing private key contents.

Use `npm run gsc:submit` after verified deployments to submit `https://autocaption.app/sitemap.xml` and `https://autocaption.app/feed.xml` through the Search Console Sitemaps API. The command returns the fresh sitemap/feed records with last submitted/downloaded times, pending state, errors, warnings, submitted counts, and indexed counts. It cannot force immediate indexing for ordinary pages.

Use `npm run gsc:inspect` to check URL Inspection status for `/`, `/caption`, `/pricing`, `/roman-urdu-caption-generator`, `/blog`, and all current blog articles. For a smaller check, pass comma-separated paths or absolute URLs with `-- --urls /caption,/blog`. Treat `Submitted and indexed` as indexing evidence; treat `Discovered - currently not indexed` and `URL is unknown to Google` as not indexed.

## Decision process

1. Compare query/page performance and period-over-period changes.
2. Check high-impression low-CTR pages, positions 4-20, gainers, losers, missing intent, and cannibalization.
3. Research the current SERP for the best candidate in the target country.
4. Check whether the candidate would cannibalize `/`, `/caption`, `/pricing`, `/roman-urdu-caption-generator`, or an existing blog URL.
5. Choose one high-leverage change.
6. Implement only the files needed for that change.
7. Update `seo/performance-log.md` with the exact available baseline and a 14-day follow-up.

## Verification

```bash
npm run check
npm run seo:audit
git diff --check
git status --short
git -C auto-caption-studio-app status --short
```

Confirm the selected URL has a unique title, description, H1, self-canonical, structurally valid JSON-LD, working internal links, and sitemap coverage. Record unavailable external data explicitly.

## Publishing and indexing

After verified SEO/page changes are pushed to `main`, wait for the Vercel deployment triggered by GitHub or verify the live routes directly if deployment status is unavailable. Confirm newly created or updated blog/tool URLs are present in `https://autocaption.app/sitemap.xml`, then run `npm run gsc:submit` and `npm run gsc:inspect` for the affected URLs.

Google Search Console does not provide a normal public API to force immediate indexing for ordinary website pages. Do not claim a page is indexed until URL Inspection or Search Console performance/index data confirms it. Record the exact indexing status or blocker in `seo/performance-log.md`.

Keep render-critical assets crawlable in `robots.txt`. Do not block Next.js `/_next/` assets unless a future audit proves the blocked files are non-critical; Google Search Central warns that blocking resource files can make a page harder for crawlers to understand.
