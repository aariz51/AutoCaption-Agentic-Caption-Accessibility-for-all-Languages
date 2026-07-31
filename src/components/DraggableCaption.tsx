"use client";

import { useRef, useCallback, useState } from "react";
import type { CaptionStyleConfig } from "@/lib/caption-styles";
import {
  getActiveCaptionWordIndex,
  getCaptionWords,
  getEffectStyle,
  getAnimationClass,
  isWordAnimation,
} from "@/lib/caption-styles";

interface DraggableCaptionProps {
  text: string;
  start: number;
  end: number;
  currentTime: number;
  style: CaptionStyleConfig;
  captionKey: number;
  onPositionChange: (x: number, y: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export function DraggableCaption({
  text,
  start,
  end,
  currentTime,
  style,
  captionKey,
  onPositionChange,
  containerRef,
}: DraggableCaptionProps) {
  const captionRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const dragStart = useRef({ x: 0, y: 0, posX: 0, posY: 0 });

  // Determine if we have a highlight color
  const hasHighlight =
    style.highlightColor && style.highlightColor !== "transparent";
  const isWordMode = isWordAnimation(style.animation);
  const activeWordColor = hasHighlight ? style.highlightColor : "#FFD400";
  const words = isWordMode ? getCaptionWords(text) : [];
  const activeWordIndex = isWordMode
    ? getActiveCaptionWordIndex(text, start, end, currentTime)
    : -1;

  // Build the inline styles for caption text
  const captionTextStyle: React.CSSProperties = {
    fontFamily: style.fontFamily,
    fontSize: `${style.fontSize}px`,
    fontWeight: style.fontWeight,
    lineHeight: style.lineHeight,
    letterSpacing: `${style.letterSpacing}px`,
    textTransform: style.textTransform,
    color: style.textColor,
    padding: `${style.paddingY}px ${style.paddingX}px`,
    borderRadius: `${style.borderRadius}px`,
    display: isWordMode ? "inline-flex" : "inline-block",
    flexWrap: isWordMode ? "wrap" : undefined,
    alignItems: isWordMode ? "center" : undefined,
    justifyContent: isWordMode
      ? style.horizontalAlign === "left"
        ? "flex-start"
        : style.horizontalAlign === "right"
          ? "flex-end"
          : "center"
      : undefined,
    gap: isWordMode ? "0.18em 0.22em" : undefined,
    textAlign: style.horizontalAlign as "left" | "center" | "right",
    willChange: "opacity, clip-path, filter, transform",

    // Background: either highlight color or regular background
    backgroundColor:
      isWordMode
        ? style.backgroundColor
        : hasHighlight && style.animation === "highlight"
          ? "transparent" // highlight animation handles its own background
          : hasHighlight
            ? style.highlightColor
            : style.backgroundColor,

    // Stroke
    WebkitTextStroke:
      style.strokeWidth > 0
        ? `${style.strokeWidth}px ${style.strokeColor}`
        : undefined,

    // Highlight animation uses background-image gradient
    ...(style.animation === "highlight" && hasHighlight
      ? {
          backgroundImage: `linear-gradient(${style.highlightColor}, ${style.highlightColor})`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "left center",
          backgroundSize: "0% 100%",
        }
      : {}),

    // Apply static effect styles
    ...getEffectStyle(style.effect, style.textColor),
  };

  // Glitch needs continuous animation on the span
  if (style.effect === "glitch" && style.animation !== "glitch-pop") {
    captionTextStyle.animation = "capGlitch 0.3s infinite";
  }

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(true);
      dragStart.current = {
        x: e.clientX,
        y: e.clientY,
        posX: style.positionX,
        posY: style.positionY,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    },
    [style.positionX, style.positionY]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!isDragging || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const captionRect = captionRef.current?.getBoundingClientRect();
      const halfWidthPct = captionRect
        ? Math.min(45, (captionRect.width / rect.width) * 50)
        : 5;
      const halfHeightPct = captionRect
        ? Math.min(45, (captionRect.height / rect.height) * 50)
        : 5;

      const deltaXPct = ((e.clientX - dragStart.current.x) / rect.width) * 100;
      const deltaYPct =
        ((e.clientY - dragStart.current.y) / rect.height) * 100;

      const newX = Math.max(
        halfWidthPct + 2,
        Math.min(98 - halfWidthPct, dragStart.current.posX + deltaXPct)
      );
      const newY = Math.max(
        halfHeightPct + 2,
        Math.min(98 - halfHeightPct, dragStart.current.posY + deltaYPct)
      );

      onPositionChange(newX, newY);
    },
    [isDragging, containerRef, onPositionChange]
  );

  const handlePointerUp = useCallback((e?: React.PointerEvent) => {
    if (e?.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  }, []);

  // Snap guides
  const showCenterX = Math.abs(style.positionX - 50) < 2;
  const showCenterY = Math.abs(style.positionY - 50) < 2;

  // Animation class for inner span ONLY
  const animClass = getAnimationClass(style.animation);

  return (
    <>
      {/* Snap guides when dragging */}
      {isDragging && showCenterX && (
        <div
          className="absolute top-0 bottom-0 w-px pointer-events-none z-20"
          style={{ left: "50%", backgroundColor: "rgba(255,255,255,0.3)" }}
        />
      )}
      {isDragging && showCenterY && (
        <div
          className="absolute left-0 right-0 h-px pointer-events-none z-20"
          style={{ top: "50%", backgroundColor: "rgba(255,255,255,0.3)" }}
        />
      )}

      {/* Outer wrapper — POSITION ONLY, never animated */}
      <div
        ref={captionRef}
        className="absolute z-10"
        style={{
          left: `${style.positionX}%`,
          top: `${style.positionY}%`,
          transform: "translate(-50%, -50%)",
          maxWidth: "90%",
          cursor: isDragging ? "grabbing" : "grab",
          userSelect: "none",
          touchAction: "none",
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onLostPointerCapture={() => setIsDragging(false)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        {/* Drag handle */}
        {(isHovered || isDragging) && (
          <div
            className="absolute -top-6 left-1/2 -translate-x-1/2 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] whitespace-nowrap pointer-events-none"
            style={{
              backgroundColor: "rgba(0,0,0,0.7)",
              color: "rgba(255,255,255,0.8)",
            }}
          >
            <svg className="size-3" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 9h4V6h3l-5-5-5 5h3v3zm-1 1H6V7l-5 5 5 5v-3h3v-4zm14 2l-5-5v3h-3v4h3v3l5-5zm-9 3h-4v3H7l5 5 5-5h-3v-3z" />
            </svg>
            Drag to move
          </div>
        )}

        {/* Drag outline */}
        {(isHovered || isDragging) && (
          <div
            className="absolute inset-[-4px] rounded-lg border-2 border-dashed pointer-events-none"
            style={{ borderColor: "rgba(255,255,255,0.4)" }}
          />
        )}

        {/* Inner span — ALL animations apply HERE */}
        <span
          key={captionKey}
          className={`inline-block text-center ${isWordMode ? "cap-word-wrap" : ""} ${animClass}`}
          style={captionTextStyle}
        >
          {isWordMode
            ? words.map((word, i) => {
                const active = i === activeWordIndex;
                return (
                  <span
                    key={`${word}-${i}`}
                    className={`cap-word cap-word-${style.animation} ${active ? "active" : ""}`}
                    style={
                      active
                        ? {
                            color:
                              style.animation === "word-pop" ||
                              style.animation === "word-bounce"
                                ? "#0B0B0F"
                                : style.animation === "karaoke" ||
                                  style.animation === "color-swap"
                                ? activeWordColor
                                : style.textColor,
                            backgroundColor:
                              style.animation === "karaoke" ||
                              style.animation === "word-pop" ||
                              style.animation === "word-bounce"
                                ? activeWordColor
                                : "transparent",
                            textShadow:
                              style.animation === "color-swap"
                                ? `0 0 12px ${activeWordColor}`
                                : undefined,
                          }
                        : undefined
                    }
                  >
                    {word}
                  </span>
                );
              })
            : text}
        </span>
      </div>
    </>
  );
}
