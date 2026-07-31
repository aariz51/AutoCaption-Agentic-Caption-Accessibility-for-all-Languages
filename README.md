# captions.ai clone

Pixel-perfect clone of [captions.ai](https://captions.ai) — built with Next.js 16, React 19, Tailwind CSS v4, and shadcn/ui.

![Desktop screenshot](docs/design-references/clone-03-fullpage.png)

## What's in here

- **`src/app/`** — Next.js App Router entry (layout, globals, page)
- **`src/components/`** — section components:
  - `SiteHeader.tsx` — fixed glassmorphic header with nav + sign-up CTA
  - `StudioHero.tsx` — hero title + "studio" panel with mode toggle, upload box, style carousel, legal notice
  - `UploadPromptBox.tsx` — video import UI mockup (dashed dropzone, attach/add-style/create-video actions)
  - `StyleCarousel.tsx` — horizontally-scrolling strip of 20 video-style thumbnails with hover-to-play video
  - `FeaturesSection.tsx` — two feature cards ("From idea to video…" and "Custom avatars…")
  - `PressLogosMarquee.tsx` — infinite-scrolling "As seen in:" press logos (CNBC, Bloomberg, NYT, AXIOS, Forbes, NYSE, Business Insider, TechCrunch)
  - `AboutCaptions.tsx` — about section with Mirage link, Learn-more + Get-Captions CTAs, and the selfie composition
  - `SiteFooter.tsx` — white rounded-top footer with 4 link columns, social icons, and legal row
  - `PageBackground.tsx` — watercolor gradient background + SVG grain filter
  - `icons.tsx` — Captions wordmark + all inline icon components
- **`src/lib/content.ts`** — extracted copy / link data for styles, features, footer, socials
- **`src/types/index.ts`** — TypeScript interfaces for the content shapes
- **`public/`** — all real assets from captions.ai:
  - `images/hero-gradient-desktop.jpeg` (watercolor background)
  - `images/start-{1,2,3}-light.png` (feature / about illustrations)
  - `images/styles/` (20 video-style thumbnails)
  - `videos/styles/` (5 MP4 preview videos)
  - `seo/` (favicon, apple-touch-icon, OG image)
- **`docs/research/`** — extraction artifacts from the live site:
  - `DESIGN_TOKENS.md` — exact colors, typography, spacing, radii, shadows
  - `PAGE_TOPOLOGY.md` — section layout map and z-index stack
  - `BEHAVIORS.md` — interaction sweep findings (scroll, click, hover, responsive breakpoints)
- **`docs/design-references/`** — desktop + mobile reference screenshots
- **`scripts/download-assets.mjs`** — Node script that fetches all assets from captions.ai CDN into `public/`

## Commands

```bash
npm install
npm run dev        # start dev server
npm run build      # production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
```

## Tech choices

- **Framework:** Next.js 16 App Router + React 19, TypeScript strict.
- **Styling:** Tailwind CSS v4 (`@theme inline`) with captions.ai ink palette mapped to CSS variables (`--ink-900`…`--ink-75`, `--blue-50`, `--surface-page`).
- **Fonts:** Google Fonts substitutes — Instrument Serif (stands in for proprietary "Exposure" serif) and Inter (stands in for "DenimINK" sans).
- **Press logos:** rendered as inline text-SVGs since the real wordmarks are proprietary.

## Fidelity notes

- H1/H2 headings, spacing, radii, box-shadows, and colors are sampled directly from `getComputedStyle()` on the live site. See [docs/research/DESIGN_TOKENS.md](docs/research/DESIGN_TOKENS.md).
- Style carousel is horizontally scroll-driven (left/right nav zones fade in/out based on `scrollLeft`). Hover on a thumbnail plays its MP4 preview inline.
- Press logos animate as a CSS marquee (`@keyframes captionsMarquee`, duplicate track for seamless loop).
- Nav dropdowns, "Sign up", and "Get Captions" CTAs are stubbed (pointless to replicate a real auth flow in a clone).

## License

MIT (template scaffold) — the clone content mirrors a real commercial site and is for educational/portfolio use only, not for redistribution.
