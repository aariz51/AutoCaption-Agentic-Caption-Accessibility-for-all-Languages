/**
 * Caption Style System v2
 *
 * Complete overhaul — all animations rewritten to avoid transform conflicts
 * with the draggable position wrapper.
 *
 * RULES:
 *   1. Animations use ONLY: opacity, clip-path, filter, text-shadow
 *   2. NO transform in animations (it conflicts with translate(-50%,-50%))
 *   3. Effects use inline styles only (no competing animations)
 *   4. Highlight uses background-image gradient animation
 */

// ─── Animation Types ────────────────────────────────────────────────

export type CaptionAnimationType =
  | "none"
  | "auto"
  | "fade-in"
  | "shrink"
  | "glow"
  | "slide-left"
  | "slide-right"
  | "zoom-in"
  | "slide-down"
  | "slide-up"
  | "highlight"
  | "bloat"
  | "wrap"
  | "typing"
  | "bouncy"
  | "beat"
  | "floating"
  | "bold"
  | "runway"
  | "word-pop"
  | "word-bounce"
  | "karaoke"
  | "flicker"
  | "glitch-pop"
  | "color-swap";

// ─── Effect Types ───────────────────────────────────────────────────

export type CaptionEffectType =
  | "none"
  | "shadow"
  | "stack"
  | "stage"
  | "neon"
  | "glitch"
  | "lower-stroke"
  | "glow"
  | "heavy-shadow"
  | "wrap"
  | "bewilder"
  | "outline"
  | "subtle-shadow"
  | "difference"
  | "background-color"
  | "subtle-glow";

// ─── Style Config ───────────────────────────────────────────────────

export interface CaptionStyleConfig {
  // Identity
  id: string;
  name: string;
  category: "preset" | "custom";

  // Text
  fontSize: number; // 16-72
  lineHeight: number; // 1.0-2.0
  fontFamily: string;
  fontWeight: number; // 400-900
  textTransform: "none" | "uppercase" | "lowercase" | "capitalize";
  letterSpacing: number; // -2 to 5

  // Colors
  textColor: string;
  backgroundColor: string; // with alpha
  highlightColor: string; // active word highlight / wrap color
  strokeColor: string;
  strokeWidth: number; // 0-5

  // Positioning
  verticalAlign: "top" | "middle" | "bottom";
  horizontalAlign: "left" | "center" | "right";
  paddingX: number;
  paddingY: number;
  borderRadius: number;

  // Draggable position (percentage 0-100)
  positionX: number; // 50 = center
  positionY: number; // 85 = near bottom

  // Animation & Effect
  animation: CaptionAnimationType;
  effect: CaptionEffectType;
}

const WORD_ANIMATION_TYPES: CaptionAnimationType[] = [
  "word-pop",
  "word-bounce",
  "karaoke",
  "color-swap",
];

export function isWordAnimation(animation: CaptionAnimationType): boolean {
  return WORD_ANIMATION_TYPES.includes(animation);
}

export function getCaptionWords(text: string): string[] {
  return text.trim().split(/\s+/).filter(Boolean);
}

export function getActiveCaptionWordIndex(
  text: string,
  start: number,
  end: number,
  currentTime: number
): number {
  const words = getCaptionWords(text);
  if (!words.length) return -1;
  const duration = Math.max(0.12, end - start);
  const progress = Math.min(0.999, Math.max(0, (currentTime - start) / duration));
  return Math.min(words.length - 1, Math.floor(progress * words.length));
}

// ─── Default Config ─────────────────────────────────────────────────

export const DEFAULT_STYLE: CaptionStyleConfig = {
  id: "basic",
  name: "Basic",
  category: "preset",
  fontSize: 22,
  lineHeight: 1.3,
  fontFamily: "'Inter', sans-serif",
  fontWeight: 600,
  textTransform: "uppercase",
  letterSpacing: 0,
  textColor: "#FFFFFF",
  backgroundColor: "rgba(0,0,0,0.7)",
  highlightColor: "transparent",
  strokeColor: "transparent",
  strokeWidth: 0,
  verticalAlign: "bottom",
  horizontalAlign: "center",
  paddingX: 16,
  paddingY: 8,
  borderRadius: 8,
  positionX: 50,
  positionY: 85,
  animation: "fade-in",
  effect: "none",
};

// ─── Default applied to freshly generated captions ──────────────────
// This is the style every new caption gets on generation (Word Pop, no
// effect, Poppins). Kept separate from DEFAULT_STYLE so the presets — which
// inherit DEFAULT_STYLE — stay exactly as designed.
export const GENERATION_DEFAULT_STYLE: CaptionStyleConfig = {
  ...DEFAULT_STYLE,
  id: "word-pop-default",
  name: "Word Pop",
  fontFamily: "'Poppins', sans-serif",
  fontWeight: 700,
  fontSize: 39,
  lineHeight: 1,
  textTransform: "none",
  letterSpacing: 0,
  textColor: "#FFFFFF",
  backgroundColor: "transparent",
  highlightColor: "#FFD700",
  strokeColor: "#000000",
  strokeWidth: 2,
  verticalAlign: "bottom",
  horizontalAlign: "center",
  positionY: 82,
  borderRadius: 7,
  animation: "word-pop",
  effect: "none",
};

// ─── Presets ────────────────────────────────────────────────────────

export const CAPTION_PRESETS: CaptionStyleConfig[] = [
  // Basic
  {
    ...DEFAULT_STYLE,
    id: "basic",
    name: "Basic",
  },

  // Revid
  {
    ...DEFAULT_STYLE,
    id: "revid",
    name: "Revid",
    fontSize: 26,
    lineHeight: 1.2,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 800,
    letterSpacing: 1,
    backgroundColor: "transparent",
    strokeColor: "#000000",
    strokeWidth: 2,
    animation: "slide-up",
    effect: "heavy-shadow",
  },

  // Ali
  {
    ...DEFAULT_STYLE,
    id: "ali",
    name: "Ali",
    fontSize: 20,
    lineHeight: 1.4,
    fontWeight: 400,
    textTransform: "none",
    letterSpacing: 0.5,
    backgroundColor: "transparent",
    animation: "fade-in",
    effect: "subtle-shadow",
  },

  // Wrap 1 (red)
  {
    ...DEFAULT_STYLE,
    id: "wrap1",
    name: "Wrap 1",
    fontSize: 24,
    fontWeight: 700,
    backgroundColor: "transparent",
    highlightColor: "#E53E3E",
    borderRadius: 6,
    animation: "highlight",
    effect: "none",
  },

  // Wrap 2 (blue)
  {
    ...DEFAULT_STYLE,
    id: "wrap2",
    name: "Wrap 2",
    fontSize: 24,
    fontWeight: 700,
    backgroundColor: "transparent",
    highlightColor: "#3B82F6",
    borderRadius: 6,
    animation: "highlight",
    effect: "none",
  },

  // Faceless
  {
    ...DEFAULT_STYLE,
    id: "faceless",
    name: "Faceless",
    fontSize: 32,
    lineHeight: 1.2,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 800,
    letterSpacing: 1,
    backgroundColor: "transparent",
    strokeColor: "#000000",
    strokeWidth: 3,
    animation: "zoom-in",
    effect: "heavy-shadow",
  },

  // Elegant
  {
    ...DEFAULT_STYLE,
    id: "elegant",
    name: "Elegant",
    fontSize: 22,
    lineHeight: 1.5,
    fontFamily: "'Playfair Display', serif",
    fontWeight: 400,
    textTransform: "none",
    letterSpacing: 1,
    textColor: "#F7F1E3",
    backgroundColor: "transparent",
    animation: "fade-in",
    effect: "subtle-glow",
  },

  // Difference
  {
    ...DEFAULT_STYLE,
    id: "difference",
    name: "Difference",
    fontSize: 24,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 700,
    backgroundColor: "rgba(0,180,120,0.85)",
    borderRadius: 8,
    animation: "slide-up",
    effect: "difference",
  },

  // Opacity
  {
    ...DEFAULT_STYLE,
    id: "opacity",
    name: "Opacity",
    backgroundColor: "rgba(0,0,0,0.4)",
    borderRadius: 12,
    animation: "fade-in",
  },

  // Playful
  {
    ...DEFAULT_STYLE,
    id: "playful",
    name: "Playful",
    fontSize: 24,
    lineHeight: 1.2,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 700,
    textTransform: "none",
    textColor: "#FF6B9D",
    backgroundColor: "transparent",
    strokeColor: "#FFFFFF",
    strokeWidth: 2,
    animation: "bouncy",
    effect: "glow",
  },

  // Bold Punch
  {
    ...DEFAULT_STYLE,
    id: "bold-punch",
    name: "Bold Punch",
    fontSize: 30,
    lineHeight: 1.1,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 900,
    letterSpacing: 2,
    textColor: "#FF4444",
    backgroundColor: "transparent",
    strokeColor: "#FFFFFF",
    strokeWidth: 2,
    animation: "zoom-in",
    effect: "stack",
  },

  // Movie
  {
    ...DEFAULT_STYLE,
    id: "movie",
    name: "Movie",
    fontSize: 18,
    lineHeight: 1.4,
    fontWeight: 400,
    textTransform: "none",
    letterSpacing: 0.5,
    backgroundColor: "transparent",
    animation: "fade-in",
    effect: "subtle-shadow",
  },

  // Outline
  {
    ...DEFAULT_STYLE,
    id: "outline",
    name: "Outline",
    fontSize: 26,
    lineHeight: 1.2,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 800,
    letterSpacing: 1,
    textColor: "transparent",
    backgroundColor: "transparent",
    strokeColor: "#FFFFFF",
    strokeWidth: 3,
    animation: "slide-up",
    effect: "outline",
  },

  // Cove
  {
    ...DEFAULT_STYLE,
    id: "cove",
    name: "Cove",
    fontSize: 18,
    textTransform: "none",
    backgroundColor: "rgba(30,30,30,0.8)",
    borderRadius: 50,
    animation: "fade-in",
  },

  // Beat
  {
    ...DEFAULT_STYLE,
    id: "beat",
    name: "Beat",
    fontSize: 24,
    lineHeight: 1.2,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 700,
    backgroundColor: "transparent",
    strokeColor: "#000000",
    strokeWidth: 2,
    animation: "beat",
    effect: "shadow",
  },

  // Floating
  {
    ...DEFAULT_STYLE,
    id: "floating",
    name: "Floating",
    fontSize: 22,
    fontWeight: 500,
    textTransform: "none",
    letterSpacing: 0.5,
    backgroundColor: "transparent",
    animation: "floating",
    effect: "subtle-glow",
  },

  // Hormozi / podcast style active-word pop
  {
    ...DEFAULT_STYLE,
    id: "hormozi-pop",
    name: "Hormozi Pop",
    fontSize: 30,
    lineHeight: 1.08,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 900,
    textColor: "#FFFFFF",
    backgroundColor: "transparent",
    highlightColor: "#FFD400",
    strokeColor: "#000000",
    strokeWidth: 3,
    animation: "word-pop",
    effect: "heavy-shadow",
    positionY: 78,
  },

  // Karaoke read-along for lyrics, podcasts and educational reels
  {
    ...DEFAULT_STYLE,
    id: "karaoke-yellow",
    name: "Karaoke",
    fontSize: 28,
    lineHeight: 1.12,
    fontFamily: "'Montserrat', sans-serif",
    fontWeight: 850,
    textColor: "#FFFFFF",
    backgroundColor: "rgba(0,0,0,0.32)",
    highlightColor: "#FFD400",
    strokeColor: "#000000",
    strokeWidth: 2,
    animation: "karaoke",
    effect: "shadow",
    positionY: 80,
  },

  // MrBeast-style large contrast with active word bounce
  {
    ...DEFAULT_STYLE,
    id: "beast-bounce",
    name: "Beast Bounce",
    fontSize: 34,
    lineHeight: 1.04,
    fontFamily: "'Bebas Neue', 'Oswald', sans-serif",
    fontWeight: 900,
    textColor: "#FFFFFF",
    backgroundColor: "transparent",
    highlightColor: "#00E5FF",
    strokeColor: "#000000",
    strokeWidth: 3,
    animation: "word-bounce",
    effect: "stack",
    positionY: 76,
  },

  // Fast meme captions with quick flicker
  {
    ...DEFAULT_STYLE,
    id: "meme-flicker",
    name: "Meme Flicker",
    fontSize: 28,
    lineHeight: 1.08,
    fontFamily: "'Impact', 'Arial Black', sans-serif",
    fontWeight: 900,
    textColor: "#FFFFFF",
    backgroundColor: "transparent",
    highlightColor: "#FF3B30",
    strokeColor: "#000000",
    strokeWidth: 3,
    animation: "flicker",
    effect: "heavy-shadow",
    positionY: 82,
  },

  // Neon glitch for gaming and tech reels
  {
    ...DEFAULT_STYLE,
    id: "neon-glitch",
    name: "Neon Glitch",
    fontSize: 28,
    lineHeight: 1.1,
    fontFamily: "'Outfit', sans-serif",
    fontWeight: 900,
    textColor: "#EAFBFF",
    backgroundColor: "rgba(0,0,0,0.25)",
    highlightColor: "#35F5C6",
    strokeColor: "#001014",
    strokeWidth: 2,
    animation: "glitch-pop",
    effect: "glitch",
    positionY: 78,
  },

  // Clean creator emphasis with color-only active word
  {
    ...DEFAULT_STYLE,
    id: "color-swap",
    name: "Color Swap",
    fontSize: 30,
    lineHeight: 1.1,
    fontFamily: "'Poppins', sans-serif",
    fontWeight: 800,
    textColor: "#FFFFFF",
    backgroundColor: "transparent",
    highlightColor: "#7CFF5B",
    strokeColor: "#000000",
    strokeWidth: 2,
    animation: "color-swap",
    effect: "heavy-shadow",
    positionY: 78,
  },
];

// ─── Get Effect CSS ─────────────────────────────────────────────────

export function getEffectStyle(
  effect: CaptionEffectType,
  textColor: string
): React.CSSProperties {
  switch (effect) {
    case "shadow":
      return { textShadow: "2px 2px 4px rgba(0,0,0,0.8)" };
    case "stack":
      return {
        textShadow:
          "1px 1px 0 #000, 2px 2px 0 #000, 3px 3px 0 #000, 4px 4px 0 rgba(0,0,0,0.5)",
      };
    case "stage":
      return {
        textShadow:
          "0 0 10px rgba(255,255,255,0.5), 0 0 20px rgba(255,255,255,0.3), 0 0 40px rgba(255,255,255,0.1)",
      };
    case "neon":
      return {
        textShadow: `0 0 5px ${textColor}, 0 0 10px ${textColor}, 0 0 20px ${textColor}, 0 0 40px ${textColor}`,
      };
    case "glitch":
      return {
        textShadow: "-2px 0 #ff0000, 2px 0 #00ffff",
      };
    case "lower-stroke":
      return {
        textShadow:
          "0 2px 0 #000, 0 3px 0 #000, 0 4px 2px rgba(0,0,0,0.5)",
      };
    case "glow":
      return {
        textShadow:
          "0 0 10px rgba(255,255,255,0.8), 0 0 20px rgba(255,255,255,0.5), 0 0 40px rgba(255,255,255,0.3)",
      };
    case "heavy-shadow":
      return {
        textShadow:
          "3px 3px 6px rgba(0,0,0,0.9), 0 0 10px rgba(0,0,0,0.5)",
      };
    case "wrap":
      return {}; // Handled via highlightColor background
    case "bewilder":
      return {
        textShadow:
          "2px -1px 0 #FF6B6B, -2px 1px 0 #4ECDC4, 0 0 8px rgba(0,0,0,0.5)",
      };
    case "outline":
      return {}; // Handled via -webkit-text-stroke
    case "subtle-shadow":
      return { textShadow: "1px 1px 3px rgba(0,0,0,0.5)" };
    case "difference":
      return { mixBlendMode: "difference" as const };
    case "background-color":
      return {}; // Handled via backgroundColor
    case "subtle-glow":
      return {
        textShadow:
          "0 0 6px rgba(255,255,255,0.4), 0 0 12px rgba(255,255,255,0.2)",
      };
    default:
      return {};
  }
}

// ─── Get Animation CSS Class ────────────────────────────────────────

export function getAnimationClass(animation: CaptionAnimationType): string {
  switch (animation) {
    case "none":
      return "";
    case "auto":
    case "fade-in":
      return "cap-anim-fade";
    case "shrink":
      return "cap-anim-shrink";
    case "glow":
      return "cap-anim-glow";
    case "slide-left":
      return "cap-anim-slide-left";
    case "slide-right":
      return "cap-anim-slide-right";
    case "zoom-in":
      return "cap-anim-zoom";
    case "slide-down":
      return "cap-anim-slide-down";
    case "slide-up":
      return "cap-anim-slide-up";
    case "highlight":
      return "cap-anim-highlight";
    case "bloat":
      return "cap-anim-bloat";
    case "wrap":
      return "cap-anim-wrap";
    case "typing":
      return "cap-anim-typing";
    case "bouncy":
      return "cap-anim-bouncy";
    case "beat":
      return "cap-anim-beat";
    case "floating":
      return "cap-anim-floating";
    case "bold":
      return "cap-anim-bold";
    case "runway":
      return "cap-anim-runway";
    case "word-pop":
      return "cap-anim-word-pop";
    case "word-bounce":
      return "cap-anim-word-bounce";
    case "karaoke":
      return "cap-anim-karaoke";
    case "flicker":
      return "cap-anim-flicker";
    case "glitch-pop":
      return "cap-anim-glitch-pop";
    case "color-swap":
      return "cap-anim-color-swap";
    default:
      return "cap-anim-fade";
  }
}

// ─── All Animation Keyframes CSS ────────────────────────────────────
//
// CRITICAL: Animations must NOT use `transform` because the outer
// draggable wrapper uses `translate(-50%, -50%)` for centering.
// Instead we use: opacity, clip-path, filter, text-shadow, letter-spacing.

export const CAPTION_ANIMATION_CSS = `
/* ── Fade In ──────────────────────────────────────────────────────── */
@keyframes capFade {
  from { opacity: 0; }
  to   { opacity: 1; }
}
.cap-anim-fade {
  animation: capFade 0.35s ease-out both;
}

/* ── Shrink (scale down into place) ───────────────────────────────── */
@keyframes capShrink {
  from { opacity: 0; filter: blur(4px); letter-spacing: 8px; }
  to   { opacity: 1; filter: blur(0);   letter-spacing: inherit; }
}
.cap-anim-shrink {
  animation: capShrink 0.4s ease-out both;
}

/* ── Glow (pulse glow on appear) ──────────────────────────────────── */
@keyframes capGlow {
  0%   { opacity: 0; text-shadow: none; }
  50%  { opacity: 1; text-shadow: 0 0 20px rgba(255,255,255,0.9), 0 0 40px rgba(255,255,255,0.5); }
  100% { opacity: 1; text-shadow: 0 0 8px rgba(255,255,255,0.3); }
}
.cap-anim-glow {
  animation: capGlow 0.6s ease-out both;
}

/* ── Slide Left ───────────────────────────────────────────────────── */
@keyframes capSlideLeft {
  from { opacity: 0; clip-path: inset(0 0 0 100%); }
  to   { opacity: 1; clip-path: inset(0 0 0 0); }
}
.cap-anim-slide-left {
  animation: capSlideLeft 0.4s cubic-bezier(0.22,1,0.36,1) both;
}

/* ── Slide Right ──────────────────────────────────────────────────── */
@keyframes capSlideRight {
  from { opacity: 0; clip-path: inset(0 100% 0 0); }
  to   { opacity: 1; clip-path: inset(0 0 0 0); }
}
.cap-anim-slide-right {
  animation: capSlideRight 0.4s cubic-bezier(0.22,1,0.36,1) both;
}

/* ── Zoom In (blur + scale simulation via letter-spacing) ─────────── */
@keyframes capZoom {
  0%   { opacity: 0; filter: blur(6px); letter-spacing: -3px; }
  70%  { opacity: 1; filter: blur(0);   letter-spacing: 1px; }
  100% { opacity: 1; filter: blur(0);   letter-spacing: inherit; }
}
.cap-anim-zoom {
  animation: capZoom 0.35s cubic-bezier(0.34,1.56,0.64,1) both;
}

/* ── Slide Down ───────────────────────────────────────────────────── */
@keyframes capSlideDown {
  from { opacity: 0; clip-path: inset(0 0 100% 0); }
  to   { opacity: 1; clip-path: inset(0 0 0 0); }
}
.cap-anim-slide-down {
  animation: capSlideDown 0.4s cubic-bezier(0.22,1,0.36,1) both;
}

/* ── Slide Up ─────────────────────────────────────────────────────── */
@keyframes capSlideUp {
  from { opacity: 0; clip-path: inset(100% 0 0 0); }
  to   { opacity: 1; clip-path: inset(0 0 0 0); }
}
.cap-anim-slide-up {
  animation: capSlideUp 0.4s cubic-bezier(0.22,1,0.36,1) both;
}

/* ── Highlight (background sweeps left→right) ─────────────────────── */
@keyframes capHighlight {
  from { background-size: 0% 100%; }
  to   { background-size: 100% 100%; }
}
.cap-anim-highlight {
  background-repeat: no-repeat;
  background-position: left center;
  animation: capHighlight 0.5s ease-out forwards;
}

/* ── Bloat (expand from center) ───────────────────────────────────── */
@keyframes capBloat {
  0%   { opacity: 0; filter: blur(8px); clip-path: inset(40% 40% 40% 40%); }
  60%  { opacity: 1; filter: blur(0);   clip-path: inset(-5% -5% -5% -5%); }
  100% { opacity: 1; filter: blur(0);   clip-path: inset(0 0 0 0); }
}
.cap-anim-bloat {
  animation: capBloat 0.5s cubic-bezier(0.34,1.56,0.64,1) both;
}

/* ── Wrap (reveal left→right) ─────────────────────────────────────── */
@keyframes capWrap {
  from { clip-path: inset(0 100% 0 0); }
  to   { clip-path: inset(0 0 0 0); }
}
.cap-anim-wrap {
  animation: capWrap 0.5s ease-out both;
}

/* ── Typing (character reveal) ────────────────────────────────────── */
@keyframes capTyping {
  from { clip-path: inset(0 100% 0 0); }
  to   { clip-path: inset(0 0% 0 0); }
}
.cap-anim-typing {
  animation: capTyping 0.8s steps(20, end) both;
}

/* ── Bouncy (pop in) ──────────────────────────────────────────────── */
@keyframes capBouncy {
  0%   { opacity: 0; filter: blur(4px); clip-path: inset(100% 0 0 0); }
  50%  { opacity: 1; filter: blur(0);   clip-path: inset(-8% 0 0 0); }
  70%  { clip-path: inset(2% 0 0 0); }
  100% { opacity: 1; clip-path: inset(0 0 0 0); }
}
.cap-anim-bouncy {
  animation: capBouncy 0.5s cubic-bezier(0.34,1.56,0.64,1) both;
}

/* ── Beat (pulse) ─────────────────────────────────────────────────── */
@keyframes capBeat {
  0%   { opacity: 1; letter-spacing: inherit; }
  15%  { letter-spacing: 3px; }
  30%  { letter-spacing: inherit; }
  45%  { letter-spacing: 1.5px; }
  60%  { letter-spacing: inherit; }
}
.cap-anim-beat {
  animation: capFade 0.2s ease-out, capBeat 0.8s ease-in-out 0.2s;
}

/* ── Floating (gentle appear + drift) ─────────────────────────────── */
@keyframes capFloat {
  from { opacity: 0; }
  to   { opacity: 1; }
}
@keyframes capFloatDrift {
  0%, 100% { filter: brightness(1); }
  50%      { filter: brightness(1.1); }
}
.cap-anim-floating {
  animation: capFloat 0.5s ease-out both, capFloatDrift 3s ease-in-out 0.5s infinite;
}

/* ── Bold (weight transition) ─────────────────────────────────────── */
@keyframes capBold {
  from { opacity: 0; filter: blur(3px); }
  to   { opacity: 1; filter: blur(0); }
}
.cap-anim-bold {
  animation: capBold 0.3s ease-out both;
}

/* ── Runway (3D reveal via clip) ──────────────────────────────────── */
@keyframes capRunway {
  from { opacity: 0; clip-path: inset(50% 10% 50% 10%); filter: blur(4px); }
  to   { opacity: 1; clip-path: inset(0 0 0 0); filter: blur(0); }
}
.cap-anim-runway {
  animation: capRunway 0.5s ease-out both;
}

/* ── Viral whole-caption presets ─────────────────────────────────── */
@keyframes capFlicker {
  0%, 100% { opacity: 1; filter: contrast(1); }
  12% { opacity: 0.45; }
  20% { opacity: 1; filter: contrast(1.4); }
  34% { opacity: 0.68; }
  48% { opacity: 1; }
}
.cap-anim-flicker {
  animation: capFlicker 0.42s steps(2, end) both;
}

@keyframes capGlitchPop {
  0% { opacity: 0; filter: blur(6px) hue-rotate(0deg); clip-path: inset(38% 0 38% 0); }
  42% { opacity: 1; filter: blur(0) hue-rotate(18deg); clip-path: inset(0 0 0 0); }
  68% { filter: hue-rotate(-16deg); }
  100% { opacity: 1; filter: none; }
}
.cap-anim-glitch-pop {
  animation: capGlitchPop 0.46s ease-out both;
}

.cap-anim-word-pop,
.cap-anim-word-bounce,
.cap-anim-karaoke,
.cap-anim-color-swap {
  animation: capFade 0.16s ease-out both;
}

.cap-word-wrap {
  display: inline-flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 0.18em;
  white-space: normal;
}

.cap-word {
  display: inline-block;
  border-radius: 0.22em;
  padding: 0 0.08em;
  transition:
    transform 90ms cubic-bezier(0.34,1.56,0.64,1),
    color 90ms ease,
    background-color 90ms ease,
    text-shadow 90ms ease,
    filter 90ms ease;
  transform-origin: center bottom;
}

.cap-word.active.cap-word-pop {
  transform: scale(1.18);
}

.cap-word.active.cap-word-bounce {
  animation: capWordBounce 0.26s cubic-bezier(0.34,1.56,0.64,1) both;
}

@keyframes capWordBounce {
  0% { transform: translateY(0) scale(1); }
  45% { transform: translateY(-0.16em) scale(1.2); }
  100% { transform: translateY(0) scale(1.08); }
}

.cap-word.active.cap-word-karaoke {
  transform: scale(1.08);
}

.cap-word.active.cap-word-color-swap {
  transform: scale(1.08);
  filter: brightness(1.12);
}

/* ── Glitch effect (continuous) ───────────────────────────────────── */
@keyframes capGlitch {
  0%   { text-shadow: -2px 0 #ff0000, 2px 0 #00ffff; }
  25%  { text-shadow: 2px 0 #ff0000, -2px 0 #00ffff; }
  50%  { text-shadow: -1px -1px #ff0000, 1px 1px #00ffff; }
  75%  { text-shadow: 1px 0 #ff0000, -1px 0 #00ffff; }
  100% { text-shadow: -2px 0 #ff0000, 2px 0 #00ffff; }
}
`;

// ─── Animation Labels ───────────────────────────────────────────────

export const ANIMATION_OPTIONS: {
  key: CaptionAnimationType;
  label: string;
  category: "caption" | "basic" | "special";
}[] = [
  { key: "highlight", label: "Highlight", category: "caption" },
  { key: "bloat", label: "Bloat", category: "caption" },
  { key: "wrap", label: "Wrap", category: "caption" },
  { key: "bold", label: "Bold", category: "caption" },
  { key: "runway", label: "Runway", category: "caption" },
  { key: "bouncy", label: "Bouncy", category: "caption" },
  { key: "beat", label: "Beat", category: "caption" },
  { key: "floating", label: "Floating", category: "caption" },
  { key: "word-pop", label: "Word Pop", category: "caption" },
  { key: "word-bounce", label: "Word Bounce", category: "caption" },
  { key: "karaoke", label: "Karaoke", category: "caption" },
  { key: "color-swap", label: "Color Swap", category: "caption" },
  { key: "none", label: "None", category: "basic" },
  { key: "auto", label: "Auto", category: "basic" },
  { key: "fade-in", label: "Fade In", category: "basic" },
  { key: "shrink", label: "Shrink", category: "basic" },
  { key: "glow", label: "Glow", category: "basic" },
  { key: "slide-left", label: "Slide Left", category: "basic" },
  { key: "slide-right", label: "Slide Right", category: "basic" },
  { key: "zoom-in", label: "Zoom In", category: "basic" },
  { key: "slide-down", label: "Slide Down", category: "basic" },
  { key: "slide-up", label: "Slide Up", category: "basic" },
  { key: "typing", label: "Typing", category: "special" },
  { key: "flicker", label: "Flicker", category: "special" },
  { key: "glitch-pop", label: "Glitch Pop", category: "special" },
];

// ─── Effect Labels ──────────────────────────────────────────────────

export const EFFECT_OPTIONS: {
  key: CaptionEffectType;
  label: string;
}[] = [
  { key: "none", label: "None" },
  { key: "shadow", label: "Shadow" },
  { key: "stack", label: "Stack" },
  { key: "stage", label: "Stage" },
  { key: "neon", label: "Neon" },
  { key: "glitch", label: "Glitch" },
  { key: "lower-stroke", label: "Lower Stroke" },
  { key: "glow", label: "Glow" },
  { key: "heavy-shadow", label: "Heavy Shadow" },
  { key: "wrap", label: "Wrap" },
  { key: "bewilder", label: "Bewilder" },
  { key: "outline", label: "Outline" },
  { key: "subtle-shadow", label: "Subtle Shadow" },
  { key: "difference", label: "Difference" },
  { key: "background-color", label: "Background" },
  { key: "subtle-glow", label: "Subtle Glow" },
];

// ─── Font Options ───────────────────────────────────────────────────

export const FONT_OPTIONS = [
  { value: "'Inter', sans-serif", label: "Inter" },
  { value: "'Outfit', sans-serif", label: "Outfit" },
  { value: "'Montserrat', sans-serif", label: "Montserrat" },
  { value: "'Roboto', sans-serif", label: "Roboto" },
  { value: "'Poppins', sans-serif", label: "Poppins" },
  { value: "'Playfair Display', serif", label: "Playfair" },
  { value: "'Oswald', sans-serif", label: "Oswald" },
  { value: "'Bebas Neue', sans-serif", label: "Bebas Neue" },
  { value: "'Raleway', sans-serif", label: "Raleway" },
  { value: "'Lato', sans-serif", label: "Lato" },
];

// ─── Font Weight Options ────────────────────────────────────────────

export const FONT_WEIGHT_OPTIONS = [
  { value: 300, label: "Light 300" },
  { value: 400, label: "Regular 400" },
  { value: 500, label: "Medium 500" },
  { value: 600, label: "Semi Bold 600" },
  { value: 700, label: "Bold 700" },
  { value: 800, label: "Extra Bold 800" },
  { value: 900, label: "Black 900" },
];

// ─── Background Color Presets ───────────────────────────────────────

export const BG_COLOR_PRESETS = [
  // Solids
  "rgba(0,0,0,0.8)",
  "rgba(0,0,0,0.5)",
  "rgba(255,255,255,0.9)",
  "rgba(255,255,255,0.5)",
  "#E53E3E",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#F97316",
  // Transparent
  "transparent",
];

// ─── Highlight Color Presets ────────────────────────────────────────

export const HIGHLIGHT_COLOR_PRESETS = [
  "transparent",
  "#FFD700",
  "#E53E3E",
  "#3B82F6",
  "#10B981",
  "#F59E0B",
  "#8B5CF6",
  "#EC4899",
  "#06B6D4",
  "#FF6B6B",
  "#FFFFFF",
  "#000000",
];
