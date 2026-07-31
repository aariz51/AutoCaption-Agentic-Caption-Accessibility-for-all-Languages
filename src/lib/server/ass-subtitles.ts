/**
 * Server-only: generate an ASS subtitle file from captions.
 *
 * Uses a clean, professional default style and accepts the editor's caption
 * style so server-side exports match the preview as closely as ASS allows.
 */

import type { CaptionStyleConfig } from "@/lib/caption-styles";
import { getCaptionWords, isWordAnimation } from "@/lib/caption-styles";

interface Caption {
  start: number;
  end: number;
  text: string;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** ASS time is H:MM:SS.cc (centiseconds). */
function toAssTime(sec: number): string {
  const s = Math.max(0, sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = Math.floor(s % 60);
  const cs = Math.floor((s % 1) * 100);
  return `${h}:${pad2(m)}:${pad2(ss)}.${pad2(cs)}`;
}

/** Escape text for an ASS Dialogue line. */
function escapeAss(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/\{/g, "(")
    .replace(/\}/g, ")")
    .replace(/\r?\n/g, "\\N")
    .trim();
}

export interface AssOptions {
  width: number;
  height: number;
  style?: CaptionStyleConfig;
}

function parseCssColor(input: string | undefined, fallback: string) {
  const raw = (input && input !== "transparent" ? input : fallback).trim();
  const hex = raw.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (hex) {
    const normalized =
      hex[1].length === 3
        ? hex[1].split("").map((c) => c + c).join("")
        : hex[1];
    const r = parseInt(normalized.slice(0, 2), 16);
    const g = parseInt(normalized.slice(2, 4), 16);
    const b = parseInt(normalized.slice(4, 6), 16);
    return { r, g, b, a: 1 };
  }

  const rgba = raw.match(
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i
  );
  if (rgba) {
    return {
      r: Math.round(Number(rgba[1])),
      g: Math.round(Number(rgba[2])),
      b: Math.round(Number(rgba[3])),
      a: rgba[4] === undefined ? 1 : Math.max(0, Math.min(1, Number(rgba[4]))),
    };
  }

  return parseCssColor(fallback, "#FFFFFF");
}

/** ASS colours are &HAABBGGRR. */
function toAssColor(input: string | undefined, fallback: string): string {
  const { r, g, b, a } = parseCssColor(input, fallback);
  const alpha = Math.round((1 - a) * 255);
  const part = (n: number) =>
    Math.max(0, Math.min(255, n)).toString(16).padStart(2, "0").toUpperCase();
  return `&H${part(alpha)}${part(b)}${part(g)}${part(r)}`;
}

function fontName(fontFamily: string | undefined): string {
  if (!fontFamily) return "Arial";
  const first = fontFamily.split(",")[0]?.trim() || "Arial";
  return first.replace(/^['"]|['"]$/g, "");
}

function assAlignment(style: CaptionStyleConfig | undefined): number {
  const vertical = style?.verticalAlign ?? "bottom";
  const horizontal = style?.horizontalAlign ?? "center";
  const row =
    vertical === "top" ? 6 : vertical === "middle" ? 3 : 0;
  const col = horizontal === "left" ? 1 : horizontal === "right" ? 3 : 2;
  return row + col;
}

function styleOverrides(style: CaptionStyleConfig | undefined, width: number, height: number): string {
  if (!style) return "";
  const x = Math.round((style.positionX / 100) * width);
  const y = Math.round((style.positionY / 100) * height);
  return `{\\an5\\pos(${x},${y})}`;
}

function maybeKaraokeText(caption: Caption, style: CaptionStyleConfig | undefined): string {
  if (!style || !isWordAnimation(style.animation)) return escapeAss(caption.text);
  const words = getCaptionWords(caption.text);
  if (words.length <= 1) return escapeAss(caption.text);
  const totalCs = Math.max(1, Math.round((caption.end - caption.start) * 100));
  const perWord = Math.max(1, Math.round(totalCs / words.length));
  return words.map((word) => `{\\k${perWord}}${escapeAss(word)}`).join(" ");
}

export function buildAss(captions: Caption[], opts: AssOptions): string {
  const width = Math.max(320, Math.round(opts.width) || 1280);
  const height = Math.max(240, Math.round(opts.height) || 720);
  const style = opts.style;
  const wordMode = !!style && isWordAnimation(style.animation);

  // Font + margins scale with the video height so it looks the same everywhere.
  const fontSize = style?.fontSize
    ? Math.round((style.fontSize / 480) * height)
    : Math.round(height * 0.055);
  const outline =
    style?.strokeWidth !== undefined
      ? Math.round((style.strokeWidth / 480) * height)
      : Math.max(2, Math.round(height * 0.004));
  const shadow =
    style?.effect && style.effect !== "none"
      ? Math.max(1, Math.round(height * 0.002))
      : 0;
  const marginV = Math.round(height * 0.06);
  const marginH = Math.round(width * 0.06);
  const primaryColor = wordMode
    ? toAssColor(style.highlightColor, "#FFD400")
    : toAssColor(style?.textColor, "#FFFFFF");
  const secondaryColor = toAssColor(style?.textColor, "#FFFFFF");
  const outlineColor = toAssColor(style?.strokeColor, "#000000");
  const backColor = toAssColor(style?.backgroundColor, "rgba(0,0,0,0)");
  const borderStyle =
    style?.backgroundColor && style.backgroundColor !== "transparent" ? 3 : 1;
  const bold = (style?.fontWeight ?? 700) >= 700 ? -1 : 0;
  const alignment = style?.positionX !== undefined ? 5 : assAlignment(style);

  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,${fontName(style?.fontFamily)},${fontSize},${primaryColor},${secondaryColor},${outlineColor},${backColor},${bold},0,0,0,100,100,${style?.letterSpacing ?? 0},0,${borderStyle},${outline},${shadow},${alignment},${marginH},${marginH},${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ].join("\n");

  const events = captions
    .filter((c) => c.text && c.text.trim() && c.end > c.start)
    .map(
      (c) =>
        `Dialogue: 0,${toAssTime(c.start)},${toAssTime(c.end)},Default,,0,0,0,,${styleOverrides(style, width, height)}${maybeKaraokeText(c, style)}`
    )
    .join("\n");

  return `${header}\n${events}\n`;
}
