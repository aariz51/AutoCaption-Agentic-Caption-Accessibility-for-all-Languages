# Design Tokens — captions.ai

Extracted via browser MCP (getComputedStyle) at 1440px desktop and 390px mobile.

## Typography

**Heading font:** `Exposure, serif` (proprietary — clone substitute: **Instrument Serif**, Google Fonts)
**Body font:** `DenimINK, sans-serif` (proprietary — clone substitute: **Inter**, Google Fonts)

| Use | font-size | font-weight | line-height | letter-spacing | family |
|---|---|---|---|---|---|
| H1 hero (`.hero-title`) | 48px | 400 | 67.68px | -0.48px | Exposure |
| H2 section title (`._sectionTitle_x2pw1_18`, `._title_16lso_65`) | 48px | 400 | 48px | -0.48px | Exposure |
| Card title H3 (`._cardTitle_x2pw1_69`) | 24px | 400 | 24px | -0.24px | DenimINK |
| Body lead (card description, about description) | 18px | 400 | 23.4px | — | DenimINK |
| Body default | 16px | 400 | 21.28px | — | DenimINK |
| Small / pill / legal | 13px | 400 | 18px | 0.3–0.325px | DenimINK |
| Footer legal | 14px | 400 | 18.2px | — | DenimINK |
| Button (CTA header / About primary) | 16px | 500 | — | — | DenimINK |
| Mode toggle, bottom actions | 13px | 400/500 | 18px | 0.3–0.325px | DenimINK |

**Mobile H1:** 32px / 43.2px line-height.
**Mobile H2:** 24px / 32px line-height.

## Colors (all rgb() — sampled from computed styles)

### Ink / text
- `--ink-900: rgb(29, 31, 32)` — default body text, nav, footer
- `--ink-800: rgb(42, 44, 45)` — headings, strong text, dark buttons
- `--ink-600: rgb(89, 94, 94)` — secondary paragraph text (card/about body)
- `--ink-500: rgb(126, 132, 134)` — footer link group h3 muted
- `--ink-400: rgb(159, 165, 167)` — legal notice, tertiary
- `--ink-300: rgb(190, 195, 198)` — disabled CTA text
- `--ink-200: rgb(208, 214, 215)` — button & input borders
- `--ink-100: rgb(232, 239, 242)` — film-card placeholder bg
- `--ink-75:  rgb(238, 244, 246)` — elevated button bg (attachment, add-style, create-btn)
- `--blue-50: rgb(239, 251, 255)` — feature card bg

### Surfaces
- `--surface-page: rgb(247, 245, 247)` — page-wrapper background
- `--surface-card: rgb(255, 255, 255)` — white cards, prompt box, footer, header (after scroll)
- `--surface-dark: rgb(42, 44, 45)` — primary dark button

### Accent / effects
- `--shadow-prompt-glow: rgba(190, 210, 235, 0.45) 0 0 80px` (prompt box soft blue glow)
- `--shadow-toggle: rgba(0, 0, 0, 0.05) 0 4px 10px` (mode toggle)
- `--shadow-header-inset: rgba(255, 255, 255, 0.4) 0 0 0 1.5px inset` (header glass rim)
- `--backdrop-blur-header: 120px`
- `--backdrop-blur-prompt: 50px`

### Background art
- Hero/footer gradient image: `hero-gradient-desktop.jpeg` (peach → pink → blue, painterly watercolor wash). Used as `.bg-top` (top 827px) and `.bg-bottom` (repeat near footer).
- Global grain filter: SVG `<filter id="grain">` with fractalNoise turbulence (baseFrequency 1.428, seed 2993, opacity-mapped discrete alpha, flood color rgba(84, 84, 84, 0.1)).

## Spacing scale (observed)
4 · 8 · 12 · 16 · 20 · 24 · 30 · 40 · 60 · 80 · 100 · 120 · 150 px.

- Header inset: 20px from top, side padding 15–20px
- Main content horizontal padding: 20px
- Feature cards gap: 16px
- Feature section vertical margin: 60px top/bottom
- Logos section: padding 60px 0, gap 60px
- About section: padding 150px 20px, margin-top 100px
- Footer: padding 120px 80px 80px, border-radius 40px 40px 0 0, margin-top -40px (overlaps content)

## Border radius
- Buttons (outlined / primary about): 15px
- Pill buttons (mode toggle): 58px (pill)
- Fully round (elevated buttons): 9999px
- CTA button "Create my video": 8px
- Nav menu trigger: 8px
- Film card: 8px
- Feature card graphic: 12px
- Thumbnail container: 12px
- Prompt box: 20px
- Header: 30px
- Feature card: 32px
- Footer top corners: 40px

## Shadows
- Header: `0 0 0 1.5px inset rgba(255,255,255,0.4)` plus transparent layered shadows (will animate on scroll)
- Mode toggle: `0 4px 10px rgba(0,0,0,0.05)` + `0.5px solid rgb(208,214,215)` border
- Prompt box: `0 0 80px rgba(190,210,235,0.45)`
- Elevated button: `0 0 0 0.5px inset rgb(208,214,215)`

## Page layout
- Max content width: 1400–1440px with 20px side padding on body
- Studio content max-width: 800px (centered)
- Prompt box: 768px wide
- About content: 1200px max-width, 80px gap, 620 text / 500 image columns
- Feature cards grid: 692px + 692px columns, 16px gap
- Footer content: 1280px max-width (body 1440 minus 80×2 padding)
