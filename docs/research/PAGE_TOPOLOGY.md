# Page Topology — captions.ai

Desktop viewport 1440 × 900. Document height 3985px. Mobile viewport 390 × 844.

## Top-level stack (z-index / position)

```
body (surface: white) [overflow-x: hidden]
├── header [position: fixed, top: 20px, z: 20] — glass navbar (max-width 1400px, 30px radius)
├── main
│   └── .page-wrapper [position: relative, bg: #F7F5F7]
│       ├── <svg> grain filter defs (absolute 0×0 — just defines the filter)
│       ├── .page-background [position: absolute, z: -1, full height]
│       │   ├── .bg-top [top 0, 1440×827] gradient jpeg
│       │   ├── .bg-bottom [top 2623, 1440×827] gradient jpeg
│       │   └── filter: url(#grain) applied via CSS for noise texture
│       └── .page-content
│           ├── <section> .studio-hero  (y=0, h=1149)
│           └── <section> .extended-content  (y=1149, h=2301)
└── .footer-container  (y=3410, h=575)
    └── <footer> white rounded-top pill, overlaps page (margin-top: -40px)
```

## Section map (desktop, top → bottom)

| # | Name | Selector | y | height | Interaction model |
|---|------|----------|---|--------|-------------------|
| 0 | **Header** (fixed overlay) | `header` | 20 | 75 | Static — glass pill, transparent bg with white 1.5px inset ring, 120px backdrop-blur |
| 1 | **Studio Hero** | `.studio-hero` | 0 | 1149 | Mostly static UI mockup. Style thumbnail row is horizontally scrollable (drag/wheel/nav buttons) |
|   | — H1 title | `.hero-title` | 207 (pad) | 342 | Static |
|   | — Studio mode toggle | `._modeToggleTrigger_r4wet_102` (right-aligned, "Edit") | 342 | 40 | Static display (click would open a dropdown — non-functional in clone) |
|   | — Prompt / upload box | `._promptBox_r4wet_187` | 398 | 381 | Static mock; shows "Import or drag your video" with two small cards as upload zone, bottom actions |
|   | — Style carousel wrapper | `._wrapper_ur0xu_1` | 795 | 320 | Horizontal scroll of 21 style thumbnails; left/right nav buttons fade in when scrollable |
|   | — Legal notice | `._legalNotice_r4wet_635` | 1131 | 18 | Static text with Terms and Privacy Policy links |
| 2 | **Extended content** | `.extended-content` | 1149 | 2301 | wraps the remainder |
|   | — 2a **Features section** | `._section_x2pw1_1` | 1209 | 751 | Static. H2 centered + 2 feature cards grid 2-col |
|   | — 2b **Press logos marquee** | `.logos-section` | 2020 | 323 | CSS-animated horizontal scrolling marquee (duplicate track, 8 unique logos) |
|   | — 2c **About Captions** | `._section_16lso_1` | 2443 | 1007 | Static two-column. Text left (title/body/CTAs), image right. Hidden overflow-x. |
| 3 | **Footer** | `footer` (inside `.footer-container`) | 3410 | 575 | Static white surface with 40px top radius, overlaps into gradient above |

## Visual order inside each major section

### Header (fixed, glassmorphic)
- Logo (left) — SVG wordmark 152×26
- Nav (center) — "Features ▾", "Pricing", "Resources ▾"
- CTA button (right) — "Sign up" (outlined pill, 15px radius)

### Studio Hero
1. H1 "AI that edits your video like a professional would." (centered, serif, 48px)
2. A 800px-wide column with:
   - Right-aligned mode toggle "Edit ▾"
   - Large rounded-white upload box (768×381):
     - Stacked "film cards" icon (two rounded rects with + plus icon front)
     - Label "Import or drag your video"
     - Bottom row: paperclip/attach round button, "Add style" pill (magic-wand icon), disabled dark CTA "Create my video →"
   - Style carousel (768×320): 21 thumbnail cards (175×311 each, 12px gap, video on hover)
     - Left / right nav buttons (40×40 white circle, chevron icon)
   - Legal: "By uploading a video to be edited using AI, you are agreeing to our Terms and have read our Privacy Policy."

### Extended content
- **Features** heading "Captions edits with taste, not just speed."
- Two cards side-by-side:
  1. "From idea to video, in minutes" — start-1-light.png illustration
  2. "Custom avatars to help you scale fast" — start-2-light.png illustration
- **"As seen in:"** caption + infinite marquee with 8 press logos (NYT, AXIOS, Bloomberg, CNBC, NYSE, Entrepreneur, Forbes-style, Nasdaq-like, Business Insider, etc.)
- **About Captions** — title + description mentioning Mirage, two CTAs ("Learn more" primary dark, "Get Captions" outlined), selfie image with inner mini-preview (start-3-light.png)

### Footer
- Logo top-left (152×26)
- 4 link columns: Captions / Solutions / Resources / Contact information
- Social row: LinkedIn, X, TikTok, Instagram, YouTube (24×24 each, 15px gap)
- Legal row: © 2026 NOCAP copyright + Privacy / Safety & Security / Captions on Web Terms / Captions on Web User Terms / Captions Terms

## Z-index layers
- Header: `z-index: 20`
- Prompt box: `z-index: 1` (above siblings in studio-hero)
- Page background: `z-index: -1`

## Dependencies / overlay notes
- Header is fixed and transparent — it reads the content underneath through `backdrop-filter: blur(120px)`.
- `.bg-top` and `.bg-bottom` share the same gradient jpg; top covers the hero area, bottom covers the about/pre-footer area.
- Footer has `margin-top: -40px` so its 40px top-radius overlaps the gradient below the About section.
- Grain SVG filter is defined once in page-wrapper and referenced via CSS on backgrounds for texture.

## Global resources
- Favicon: `/mrkt-static/favicon.svg`
- Apple touch icon: `/mrkt-static/apple-touch-icon.png`
- OG image: `/mrkt-static/captions-og-image.png`
- Hero gradient: `/_astro/hero-gradient-desktop.CA58DqC1.jpeg`
- Feature images: `/mrkt-static/start-{1,2,3}-light.png`
- Style thumbs & videos: `https://captions-cdn.xyz/ai-edit/…`
