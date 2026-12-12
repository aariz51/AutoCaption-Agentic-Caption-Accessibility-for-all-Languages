"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import type { Caption } from "@/lib/caption-engine";
import { formatTimestamp } from "@/lib/caption-engine";
import { enforceRealtimePlayback } from "@/lib/media-sync";
import {
  type CaptionStyleConfig,
  GENERATION_DEFAULT_STYLE,
  getEffectStyle,
  getAnimationClass,
  CAPTION_ANIMATION_CSS,
} from "@/lib/caption-styles";
import { CaptionStylePanel } from "./CaptionStylePanel";

interface CaptionEditorProps {
  captions: Caption[];
  videoUrl: string | null;
  onUpdateCaption: (index: number, text: string) => void;
  onDeleteCaption: (index: number) => void;
}

export function CaptionEditor({
  captions,
  videoUrl,
  onUpdateCaption,
  onDeleteCaption,
}: CaptionEditorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeCaptionIndex, setActiveCaptionIndex] = useState<number | null>(
    null
  );
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [captionStyle, setCaptionStyle] =
    useState<CaptionStyleConfig>(GENERATION_DEFAULT_STYLE);
  const captionListRef = useRef<HTMLDivElement>(null);
  const prevCaptionRef = useRef<string | null>(null);
  const [captionKey, setCaptionKey] = useState(0);

  // Track video time and sync with captions
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      const t = video.currentTime;
      setCurrentTime(t);

      const activeIdx = captions.findIndex(
        (c) => t >= c.start && t <= c.end
      );
      if (activeIdx !== -1) {
        const newText = captions[activeIdx].text;
        if (prevCaptionRef.current !== newText) {
          prevCaptionRef.current = newText;
          setCaptionKey((k) => k + 1);
        }
        setActiveCaptionIndex(captions[activeIdx].index);
      } else {
        if (prevCaptionRef.current !== null) {
          prevCaptionRef.current = null;
          setCaptionKey((k) => k + 1);
        }
        setActiveCaptionIndex(null);
      }
    };

    const handlePlay = () => {
      enforceRealtimePlayback(video);
      setIsPlaying(true);
    };
    const handlePause = () => setIsPlaying(false);
    const handleLoadedMetadata = () => {
      enforceRealtimePlayback(video);
      setDuration(video.duration || 0);
    };
    const handleRateChange = () => enforceRealtimePlayback(video);

    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("play", handlePlay);
    video.addEventListener("pause", handlePause);
    video.addEventListener("ratechange", handleRateChange);
    enforceRealtimePlayback(video);
    if (video.readyState >= 1) handleLoadedMetadata();

    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("play", handlePlay);
      video.removeEventListener("pause", handlePause);
      video.removeEventListener("ratechange", handleRateChange);
    };
  }, [captions]);

  // Scroll active caption into view
  useEffect(() => {
    if (activeCaptionIndex === null) return;
    const el = document.getElementById(`caption-${activeCaptionIndex}`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [activeCaptionIndex]);

  const seekTo = useCallback((time: number) => {
    const video = videoRef.current;
    if (video) {
      enforceRealtimePlayback(video);
      video.currentTime = time;
      video.play();
    }
  }, []);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    enforceRealtimePlayback(video);
    if (video.paused) video.play();
    else video.pause();
  }, []);

  // Current caption for overlay
  const currentCaption = captions.find(
    (c) => currentTime >= c.start && currentTime <= c.end
  );

  // Compute vertical position
  const getVerticalPosition = () => {
    switch (captionStyle.verticalAlign) {
      case "top":
        return "top-[8%]";
      case "middle":
        return "top-1/2 -translate-y-1/2";
      case "bottom":
      default:
        return "bottom-[10%]";
    }
  };

  // Compute horizontal alignment
  const getHorizontalAlign = () => {
    switch (captionStyle.horizontalAlign) {
      case "left":
        return "justify-start text-left";
      case "right":
        return "justify-end text-right";
      case "center":
      default:
        return "justify-center text-center";
    }
  };

  // Build inline style for caption overlay
  const captionOverlayStyle: React.CSSProperties = {
    fontFamily: captionStyle.fontFamily,
    fontSize: `${captionStyle.fontSize}px`,
    fontWeight: captionStyle.fontWeight,
    lineHeight: captionStyle.lineHeight,
    letterSpacing: `${captionStyle.letterSpacing}px`,
    textTransform: captionStyle.textTransform,
    color: captionStyle.textColor,
    backgroundColor:
      captionStyle.highlightColor && captionStyle.highlightColor !== "transparent"
        ? captionStyle.highlightColor
        : captionStyle.backgroundColor,
    padding: `${captionStyle.paddingY}px ${captionStyle.paddingX}px`,
    borderRadius: `${captionStyle.borderRadius}px`,
    WebkitTextStroke:
      captionStyle.strokeWidth > 0
        ? `${captionStyle.strokeWidth}px ${captionStyle.strokeColor}`
        : undefined,
    // Highlight animation needs gradient background
    ...(captionStyle.animation === "highlight" && captionStyle.highlightColor && captionStyle.highlightColor !== "transparent"
      ? {
          backgroundImage: `linear-gradient(${captionStyle.highlightColor}, ${captionStyle.highlightColor})`,
          backgroundRepeat: "no-repeat",
          backgroundPosition: "left center",
        }
      : {}),
    ...getEffectStyle(captionStyle.effect, captionStyle.textColor),
  };

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Top row: Video + Style Panel */}
      <div className="flex w-full flex-col gap-4 lg:flex-row lg:gap-5">
        {/* Video Preview */}
        <div className="flex w-full flex-col gap-3 lg:w-3/5">
          <div
            className="relative overflow-hidden rounded-[16px] border border-[var(--ink-200)] bg-black"
            style={{ aspectRatio: "16/9" }}
          >
            {videoUrl ? (
              <>
                <video
                  ref={videoRef}
                  src={videoUrl}
                  className="h-full w-full object-contain"
                  playsInline
                  preload="metadata"
                />
                {/* Caption overlay */}
                {currentCaption && (
                  <div
                    key={captionKey}
                    className={`absolute inset-x-0 ${getVerticalPosition()} flex ${getHorizontalAlign()} px-4 ${getAnimationClass(captionStyle.animation)}`}
                  >
                    <span
                      className="inline-block max-w-[90%]"
                      style={captionOverlayStyle}
                    >
                      {currentCaption.text}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <div className="flex h-full items-center justify-center text-[var(--ink-400)]">
                No video loaded
              </div>
            )}
          </div>

          {/* Playback controls */}
          <div className="flex items-center gap-3 rounded-xl border border-[var(--ink-200)] bg-white px-4 py-2.5">
            <button
              type="button"
              onClick={togglePlay}
              className="flex size-8 items-center justify-center rounded-full bg-[var(--ink-800)] text-white transition-transform hover:scale-105"
            >
              {isPlaying ? (
                <svg
                  className="size-4"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg
                  className="size-4 ml-0.5"
                  fill="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>

            <div className="flex-1">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onChange={(e) => {
                  const t = parseFloat(e.target.value);
                  if (videoRef.current) videoRef.current.currentTime = t;
                }}
                className="caption-scrubber w-full"
              />
            </div>

            <span className="min-w-[60px] text-right font-mono text-[12px] text-[var(--ink-500)]">
              {formatTimestamp(currentTime)} /{" "}
              {formatTimestamp(duration)}
            </span>
          </div>
        </div>

        {/* Style Panel */}
        <div className="w-full lg:w-2/5">
          <CaptionStylePanel
            style={captionStyle}
            onStyleChange={setCaptionStyle}
          />
        </div>
      </div>

      {/* Caption List */}
      <div className="flex w-full flex-col gap-3">
        <div className="flex items-center justify-between">
          <h3
            className="text-[18px] font-normal text-[var(--ink-800)]"
            style={{ fontFamily: "var(--font-serif)" }}
          >
            Captions ({captions.length})
          </h3>
        </div>

        <div
          ref={captionListRef}
          className="flex max-h-[400px] flex-col gap-2 overflow-y-auto rounded-[12px] border border-[var(--ink-200)] bg-[rgb(248,250,251)] p-3"
          style={{ scrollbarWidth: "thin" }}
        >
          {captions.length === 0 ? (
            <p className="py-8 text-center text-[14px] text-[var(--ink-400)]">
              No captions generated yet
            </p>
          ) : (
            captions.map((caption) => (
              <div
                key={caption.index}
                id={`caption-${caption.index}`}
                className={`group flex flex-col gap-1.5 rounded-xl border bg-white p-3 transition-all ${
                  activeCaptionIndex === caption.index
                    ? "border-[var(--ink-600)] shadow-md"
                    : "border-[var(--ink-100)] hover:border-[var(--ink-300)]"
                }`}
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => seekTo(caption.start)}
                    className="flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[11px] text-[var(--ink-500)] transition-colors hover:bg-[var(--ink-75)] hover:text-[var(--ink-800)]"
                  >
                    <svg
                      className="size-3"
                      fill="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    {formatTimestamp(caption.start)} →{" "}
                    {formatTimestamp(caption.end)}
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setEditingIndex(
                          editingIndex === caption.index
                            ? null
                            : caption.index
                        )
                      }
                      className={`flex size-6 items-center justify-center rounded-md transition-all ${
                        editingIndex === caption.index
                          ? "bg-blue-50 text-blue-500"
                          : "text-[var(--ink-300)] opacity-0 hover:bg-[var(--ink-75)] hover:text-[var(--ink-600)] group-hover:opacity-100"
                      }`}
                    >
                      <svg
                        className="size-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125"
                        />
                      </svg>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteCaption(caption.index)}
                      className="flex size-6 items-center justify-center rounded-md text-[var(--ink-300)] opacity-0 transition-all hover:bg-red-50 hover:text-red-500 group-hover:opacity-100"
                    >
                      <svg
                        className="size-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth={2}
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M6 18 18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                </div>

                {editingIndex === caption.index ? (
                  <textarea
                    value={caption.text}
                    onChange={(e) =>
                      onUpdateCaption(caption.index, e.target.value)
                    }
                    onBlur={() => setEditingIndex(null)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        setEditingIndex(null);
                      }
                    }}
                    autoFocus
                    rows={2}
                    className="w-full resize-none rounded-lg border border-blue-200 bg-blue-50/50 px-3 py-2 text-[14px] text-[var(--ink-800)] outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-200"
                  />
                ) : (
                  <p
                    className="cursor-pointer rounded-lg px-1 text-[14px] text-[var(--ink-800)] transition-colors hover:bg-[var(--ink-50)]"
                    onClick={() => setEditingIndex(caption.index)}
                  >
                    {caption.text}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Inject animation CSS */}
      <style jsx global>
        {CAPTION_ANIMATION_CSS}
      </style>
    </div>
  );
}
