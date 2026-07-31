"use client";

import { useState } from "react";
import {
  type CaptionStyleConfig,
  CAPTION_PRESETS,
  ANIMATION_OPTIONS,
  EFFECT_OPTIONS,
  FONT_OPTIONS,
  FONT_WEIGHT_OPTIONS,
  BG_COLOR_PRESETS,
  HIGHLIGHT_COLOR_PRESETS,
  getEffectStyle,
} from "@/lib/caption-styles";

interface CaptionStylePanelProps {
  style: CaptionStyleConfig;
  onStyleChange: (style: CaptionStyleConfig) => void;
}

const ALIGNMENT_POSITION_Y: Record<CaptionStyleConfig["verticalAlign"], number> = {
  top: 18,
  middle: 50,
  bottom: 82,
};

export function CaptionStylePanel({
  style,
  onStyleChange,
}: CaptionStylePanelProps) {
  const [activeTab, setActiveTab] = useState<"presets" | "custom">("presets");
  const [applyToAll, setApplyToAll] = useState(true);

  const updateStyle = (updates: Partial<CaptionStyleConfig>) => {
    onStyleChange({ ...style, ...updates, category: "custom" });
  };

  return (
    <div className="cap-panel">
      {/* Tabs */}
      <div className="cap-panel-tabs">
        {(["presets", "custom"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`cap-panel-tab ${activeTab === tab ? "active" : ""}`}
          >
            {tab === "presets" ? "Presets" : "Custom"}
          </button>
        ))}
      </div>

      <div className="cap-panel-scroll">
        {activeTab === "presets" ? (
          <PresetsTab style={style} onSelect={onStyleChange} />
        ) : (
          <CustomTab style={style} onChange={updateStyle} />
        )}
      </div>

      {/* Apply to All */}
      <div className="cap-panel-footer">
        <div>
          <p className="cap-panel-footer-title">Apply to all</p>
          <p className="cap-panel-footer-desc">
            Customizations apply to all captions
          </p>
        </div>
        <button
          onClick={() => setApplyToAll(!applyToAll)}
          className={`cap-toggle ${applyToAll ? "active" : ""}`}
        >
          <span className="cap-toggle-dot" />
        </button>
      </div>
    </div>
  );
}

// ─── Presets Tab ─────────────────────────────────────────────────────

function PresetsTab({
  style,
  onSelect,
}: {
  style: CaptionStyleConfig;
  onSelect: (s: CaptionStyleConfig) => void;
}) {
  return (
    <div className="cap-section-group">
      <p className="cap-section-label">
        Select a preset to add to your captions
      </p>
      <div className="cap-preset-grid">
        {CAPTION_PRESETS.map((preset) => (
          <button
            key={preset.id}
            onClick={() => onSelect(preset)}
            className={`cap-preset-btn ${
              style.id === preset.id ? "active" : ""
            }`}
          >
            {/* Mini preview */}
            <span
              className="cap-preset-preview"
              style={{
                color:
                  preset.textColor === "transparent"
                    ? "#fff"
                    : preset.textColor,
                fontFamily: preset.fontFamily,
                fontWeight: preset.fontWeight,
                textTransform: preset.textTransform,
                backgroundColor:
                  preset.highlightColor !== "transparent"
                    ? preset.highlightColor
                    : preset.backgroundColor,
                padding: "2px 6px",
                borderRadius: `${Math.min(preset.borderRadius, 8)}px`,
                WebkitTextStroke:
                  preset.strokeWidth > 0
                    ? `${Math.min(preset.strokeWidth, 1.5)}px ${preset.strokeColor}`
                    : undefined,
                ...getEffectStyle(preset.effect, preset.textColor),
              }}
            >
              {preset.name}
            </span>
            {/* Selected check */}
            {style.id === preset.id && (
              <div className="cap-preset-check">
                <svg
                  className="size-2.5 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth={3}
                  stroke="currentColor"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m4.5 12.75 6 6 9-13.5"
                  />
                </svg>
              </div>
            )}
          </button>
        ))}
      </div>

      {/* Alignment */}
      <Section title="Alignment">
        <div className="cap-align-row">
          {(["top", "middle", "bottom"] as const).map((align) => (
            <button
              key={align}
              onClick={() =>
                onSelect({
                  ...style,
                  verticalAlign: align,
                  positionY: ALIGNMENT_POSITION_Y[align],
                })
              }
              className={`cap-align-btn ${
                style.verticalAlign === align ? "active" : ""
              }`}
            >
              <AlignIcon align={align} />
              {align}
            </button>
          ))}
        </div>
      </Section>
    </div>
  );
}

// ─── Custom Tab ─────────────────────────────────────────────────────

function CustomTab({
  style,
  onChange,
}: {
  style: CaptionStyleConfig;
  onChange: (updates: Partial<CaptionStyleConfig>) => void;
}) {
  return (
    <div className="cap-section-group">
      {/* ── Animations ─────────────────────────────────────────────── */}
      <Section title="Animations">
        <div className="cap-anim-group">
          <p className="cap-subsection-label">Caption</p>
          <div className="cap-btn-grid-3">
            {ANIMATION_OPTIONS.filter((a) => a.category === "caption").map(
              (anim) => (
                <AnimButton
                  key={anim.key}
                  label={anim.label}
                  active={style.animation === anim.key}
                  onClick={() => onChange({ animation: anim.key })}
                />
              )
            )}
          </div>
          <p className="cap-subsection-label">Basic</p>
          <div className="cap-btn-grid-3">
            {ANIMATION_OPTIONS.filter((a) => a.category === "basic").map(
              (anim) => (
                <AnimButton
                  key={anim.key}
                  label={anim.label}
                  active={style.animation === anim.key}
                  onClick={() => onChange({ animation: anim.key })}
                />
              )
            )}
          </div>
          <p className="cap-subsection-label">Special</p>
          <div className="cap-btn-grid-3">
            {ANIMATION_OPTIONS.filter((a) => a.category === "special").map(
              (anim) => (
                <AnimButton
                  key={anim.key}
                  label={anim.label}
                  active={style.animation === anim.key}
                  onClick={() => onChange({ animation: anim.key })}
                />
              )
            )}
          </div>
        </div>
      </Section>

      {/* ── Effects ────────────────────────────────────────────────── */}
      <Section title="Effects">
        <div className="cap-btn-grid-3">
          {EFFECT_OPTIONS.map((eff) => (
            <button
              key={eff.key}
              onClick={() => onChange({ effect: eff.key })}
              className={`cap-effect-btn ${
                style.effect === eff.key ? "active" : ""
              }`}
            >
              {eff.label}
            </button>
          ))}
        </div>
      </Section>

      {/* ── Font ───────────────────────────────────────────────────── */}
      <Section title="Font">
        <div className="cap-font-section">
          {/* Font Family Dropdown */}
          <div className="cap-input-group">
            <label className="cap-input-label">Font Family</label>
            <select
              value={style.fontFamily}
              onChange={(e) => onChange({ fontFamily: e.target.value })}
              className="cap-select"
            >
              {FONT_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>

          {/* Font Weight Dropdown */}
          <div className="cap-input-group">
            <label className="cap-input-label">Font Weight</label>
            <select
              value={style.fontWeight}
              onChange={(e) =>
                onChange({ fontWeight: parseInt(e.target.value) })
              }
              className="cap-select"
            >
              {FONT_WEIGHT_OPTIONS.map((w) => (
                <option key={w.value} value={w.value}>
                  {w.label}
                </option>
              ))}
            </select>
          </div>

          {/* Font Size Slider */}
          <SliderControl
            label="Font Size"
            value={style.fontSize}
            min={12}
            max={56}
            suffix="px"
            onChange={(v) => onChange({ fontSize: v })}
          />

          {/* Line Height */}
          <SliderControl
            label="Line Height"
            value={style.lineHeight}
            min={0.8}
            max={2}
            step={0.1}
            onChange={(v) => onChange({ lineHeight: v })}
          />
        </div>
      </Section>

      {/* ── Personalize ────────────────────────────────────────────── */}
      <Section title="Personalize It">
        <div className="cap-color-section">
          {/* Background Color */}
          <div className="cap-input-group">
            <label className="cap-input-label">Background Color</label>
            <div className="cap-color-swatches">
              {BG_COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  onClick={() => onChange({ backgroundColor: color })}
                  className={`cap-swatch ${
                    style.backgroundColor === color ? "active" : ""
                  } ${color === "transparent" ? "transparent" : ""}`}
                  style={{
                    backgroundColor:
                      color === "transparent" ? undefined : color,
                  }}
                  title={color}
                >
                  {color === "transparent" && (
                    <svg
                      className="size-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path d="M18.364 5.636L5.636 18.364" />
                    </svg>
                  )}
                </button>
              ))}
              <label className="cap-swatch picker" title="Custom color">
                <input
                  type="color"
                  value={
                    style.backgroundColor.startsWith("rgba")
                      ? "#000000"
                      : style.backgroundColor === "transparent"
                        ? "#000000"
                        : style.backgroundColor
                  }
                  onChange={(e) =>
                    onChange({ backgroundColor: e.target.value })
                  }
                  className="sr-only"
                />
                <svg
                  className="size-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </label>
            </div>
          </div>

          {/* Highlight Color */}
          <div className="cap-input-group">
            <label className="cap-input-label">Highlight Color</label>
            <div className="cap-color-swatches">
              {HIGHLIGHT_COLOR_PRESETS.map((color) => (
                <button
                  key={color}
                  onClick={() => onChange({ highlightColor: color })}
                  className={`cap-swatch ${
                    style.highlightColor === color ? "active" : ""
                  } ${color === "transparent" ? "transparent" : ""}`}
                  style={{
                    backgroundColor:
                      color === "transparent" ? undefined : color,
                  }}
                  title={color}
                >
                  {color === "transparent" && (
                    <svg
                      className="size-3"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                    >
                      <path d="M18.364 5.636L5.636 18.364" />
                    </svg>
                  )}
                </button>
              ))}
              <label className="cap-swatch picker" title="Custom color">
                <input
                  type="color"
                  value={
                    style.highlightColor === "transparent"
                      ? "#FFD700"
                      : style.highlightColor
                  }
                  onChange={(e) =>
                    onChange({ highlightColor: e.target.value })
                  }
                  className="sr-only"
                />
                <svg
                  className="size-3"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </label>
            </div>
          </div>

          {/* Text Color */}
          <div className="cap-input-group">
            <label className="cap-input-label">Text Color</label>
            <div className="cap-color-inline">
              <input
                type="color"
                value={
                  style.textColor === "transparent" ? "#FFFFFF" : style.textColor
                }
                onChange={(e) => onChange({ textColor: e.target.value })}
                className="cap-color-picker"
              />
              <span className="cap-color-value">{style.textColor}</span>
            </div>
          </div>

          {/* Stroke */}
          <div className="cap-input-group">
            <label className="cap-input-label">Stroke</label>
            <div className="cap-stroke-row">
              <input
                type="color"
                value={
                  style.strokeColor === "transparent"
                    ? "#000000"
                    : style.strokeColor
                }
                onChange={(e) => onChange({ strokeColor: e.target.value })}
                className="cap-color-picker"
              />
              <SliderControl
                label=""
                value={style.strokeWidth}
                min={0}
                max={5}
                step={0.5}
                suffix="px"
                onChange={(v) => onChange({ strokeWidth: v })}
              />
            </div>
          </div>
        </div>
      </Section>

      {/* ── Text Style ─────────────────────────────────────────────── */}
      <Section title="Text Style">
        <div className="cap-btn-grid-4">
          {(["none", "uppercase", "lowercase", "capitalize"] as const).map(
            (t) => (
              <button
                key={t}
                onClick={() => onChange({ textTransform: t })}
                className={`cap-effect-btn ${
                  style.textTransform === t ? "active" : ""
                }`}
              >
                {t === "none" ? "Aa" : t === "uppercase" ? "AA" : t === "lowercase" ? "aa" : "Aa"}
              </button>
            )
          )}
        </div>
      </Section>

      {/* ── Alignment ──────────────────────────────────────────────── */}
      <Section title="Alignment">
        <div className="cap-align-section">
          <div className="cap-align-row">
            {(["top", "middle", "bottom"] as const).map((a) => (
              <button
                key={a}
                onClick={() =>
                  onChange({
                    verticalAlign: a,
                    positionY: ALIGNMENT_POSITION_Y[a],
                  })
                }
                className={`cap-align-btn ${
                  style.verticalAlign === a ? "active" : ""
                }`}
              >
                <AlignIcon align={a} />
                {a}
              </button>
            ))}
          </div>
        </div>
      </Section>

      {/* ── Shape ──────────────────────────────────────────────────── */}
      <Section title="Shape">
        <SliderControl
          label="Border Radius"
          value={style.borderRadius}
          min={0}
          max={50}
          suffix="px"
          onChange={(v) => onChange({ borderRadius: v })}
        />
        <SliderControl
          label="Letter Spacing"
          value={style.letterSpacing}
          min={-2}
          max={5}
          step={0.5}
          suffix="px"
          onChange={(v) => onChange({ letterSpacing: v })}
        />
      </Section>
    </div>
  );
}

// ─── Shared Components ──────────────────────────────────────────────

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="cap-section">
      <h4 className="cap-section-title">{title}</h4>
      {children}
    </div>
  );
}

function AnimButton({
  label,
  active,
  onClick,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`cap-anim-btn ${active ? "active" : ""}`}
    >
      <span className={active ? "cap-anim-fade" : ""}>{label}</span>
      {active && <div className="cap-anim-btn-bar" />}
    </button>
  );
}

function SliderControl({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = "",
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (v: number) => void;
}) {
  const displayValue = Number.isInteger(step) ? value : value.toFixed(1);

  return (
    <div className="cap-slider">
      {label && (
        <div className="cap-slider-header">
          <span className="cap-slider-label">{label}</span>
          <span className="cap-slider-value">
            {displayValue}
            {suffix}
          </span>
        </div>
      )}
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="cap-slider-input"
      />
    </div>
  );
}

function AlignIcon({ align }: { align: "top" | "middle" | "bottom" }) {
  return (
    <svg className="size-3.5" viewBox="0 0 16 16" fill="currentColor">
      {align === "top" && (
        <>
          <rect x="2" y="2" width="12" height="1.5" rx="0.5" />
          <rect x="4" y="5" width="8" height="1" rx="0.5" opacity="0.4" />
          <rect x="5" y="7.5" width="6" height="1" rx="0.5" opacity="0.2" />
        </>
      )}
      {align === "middle" && (
        <>
          <rect x="3" y="6" width="10" height="1.5" rx="0.5" />
          <rect x="4" y="9" width="8" height="1" rx="0.5" opacity="0.4" />
          <rect x="5" y="4" width="6" height="1" rx="0.5" opacity="0.2" />
        </>
      )}
      {align === "bottom" && (
        <>
          <rect x="2" y="12" width="12" height="1.5" rx="0.5" />
          <rect x="4" y="9.5" width="8" height="1" rx="0.5" opacity="0.4" />
          <rect x="5" y="7" width="6" height="1" rx="0.5" opacity="0.2" />
        </>
      )}
    </svg>
  );
}
