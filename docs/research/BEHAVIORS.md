# Behavior Bible — captions.ai

Discovered during the interaction sweep (scroll, click, hover, resize).

## Scroll behaviors
- **Native scroll only.** No Lenis, no Locomotive, no `.lenis` class. Page uses default browser scroll.
- **Header stays fully transparent over the gradient.** At scroll > ~0 the header keeps the same glass style (white 1.5px inset rim, 120px backdrop-blur, transparent bg). No color swap or shadow change detected. Treat as static.
- **No fade-in / slide-up animations** on the sections themselves — the page is essentially a static single-column layout that's simply revealed as you scroll.
- `.page-background` is `position: absolute` on the wrapper (NOT fixed) so the watercolor gradient scrolls with the content.

## Click behaviors
- **Nav "Features" / "Resources"**: open dropdown menu (mega nav). Not rebuilt in clone — keep as plain triggers that do nothing.
- **Nav "Pricing"**: link to `/pricing`.
- **"Sign up" header CTA**: link (destination: app sign-up; clone can stub to `#`).
- **Studio mode toggle "Edit ▾"**: opens mode picker dropdown. Clone renders the pill but no dropdown needed.
- **Upload box**: click would open file picker. Clone: static visual.
- **Style carousel thumbnails**: clicking selects that style in the studio. Clone: hover swaps poster → playing video (see Hover below).
- **Carousel left/right nav buttons**: scroll the thumbnail row horizontally. Clone must wire these up.
- **"Learn more"** about CTA → `/overview`.
- **"Get Captions"** about CTA → stub to `#` (downloads app in real site).

## Hover behaviors
- **Style thumbnails**: on hover the still-image poster fades/swaps to the looping muted video. Default: static poster.
- **Buttons**: subtle background / opacity change on hover. No scale or lift animations detected.
- **Nav triggers**: chevron rotates on hover/open state. Minor.

## Marquee behavior (press logos)
- The `.logos` track (3040px wide) is translated with CSS `animation` at a steady linear pace. Container `.logos-container` is `overflow: hidden` and contains **two** identical `.logos` tracks side-by-side so the loop is seamless.
- Duration is long (~40–60s) and paused on hover is NOT required (not observed on source).
- Direction: right → left (negative translateX).

## Responsive behavior
Breakpoints discovered (approximate, Astro's `matchMedia` scripts hint at 780px mobile cut-off):

| Element | Desktop ≥ 1024 | Mobile ≤ 780 |
|---|---|---|
| `.hero-title` font-size | 48px / 67.68lh | 32px / 43.2lh |
| `.hero-title` padding-top | 207px | 120px |
| `._sectionTitle_x2pw1_18` (feature H2) | 48px / 48lh | 24px / 32lh |
| `._title_16lso_65` (About H2) | 48px / 48lh | 24px / 32lh |
| `._cards_x2pw1_39` grid-template-columns | `692px 692px` | `350px` (single column) |
| `._content_16lso_17` (About) flex direction | `row` | `column` |
| `.footer-sitemap` flex direction | `row` | `column` |
| `.legal` flex direction | `row` (space-between) | `column` |
| `._content_r4wet_10` (Studio) | 800px wide, 16px side padding | 390px, 16px padding |
| `._promptBox_r4wet_187` | 768px | 358px, height 282 |
| `._thumbnailContainer_ur0xu_63` | 175×311 | 131×233 |
| `header` padding | 15px 15px 15px 20px | 15px 24px 15px 20px |
| `header` display | `grid` (3 cols: logo / nav / cta) | `grid` (2 cols: logo + hamburger) |
| Nav items | visible | hidden; mobile hamburger button shown |

Tablet breakpoint (~960–1024px): content narrows but grid still 2-column for feature cards. Detailed extraction not required for pixel clone.

## Keyframes / animations
- `@keyframes marquee` / `scroll-x`: translates logos track -50% from 0 to -50% over long duration, linear infinite.
- Grain filter is static (no animation) — SVG `<feTurbulence>` with fixed seed 2993.

## Interaction model cheat sheet
- **Header**: static glass. No scroll-to-shrink / bg-swap behavior.
- **Style carousel**: scroll-driven (manual horizontal scroll + nav buttons) — NOT auto-cycling tabs.
- **Press logos**: time-driven (CSS marquee animation).
- Everything else: static single-scroll page.
