"use client";

import { useRef, useEffect, useState, useCallback } from "react";

interface FrameTimelineProps {
  videoUrl: string;
  duration: number;
  currentTime: number;
  onSeek: (time: number) => void;
}

interface FrameData {
  time: number;
  dataUrl: string;
}

/**
 * Frame timeline that extracts thumbnails from the video.
 * For long videos (>10 min), extracts fewer frames to avoid memory issues.
 * Uses a hidden video element WITHOUT crossOrigin (blob URLs don't need it).
 */
export function FrameTimeline({
  videoUrl,
  duration,
  currentTime,
  onSeek,
}: FrameTimelineProps) {
  const [frames, setFrames] = useState<FrameData[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionError, setExtractionError] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);
  const videoElRef = useRef<HTMLVideoElement | null>(null);

  // Extract frames from video
  useEffect(() => {
    if (!videoUrl || duration <= 0 || frames.length > 0) return;

    let cancelled = false;
    setIsExtracting(true);
    setExtractionError(false);

    const video = document.createElement("video");
    // DO NOT set crossOrigin for blob URLs — it causes CORS errors
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    videoElRef.current = video;

    // For long videos, extract fewer frames
    const maxFrames = duration > 600 ? 30 : duration > 120 ? 50 : 60;
    const FRAME_COUNT = Math.min(Math.ceil(duration / 5), maxFrames);
    const interval = duration / FRAME_COUNT;

    const canvas = document.createElement("canvas");
    canvas.width = 120;
    canvas.height = 68;
    const ctx = canvas.getContext("2d");

    if (!ctx) {
      setIsExtracting(false);
      setExtractionError(true);
      return;
    }

    const extractedFrames: FrameData[] = [];
    let frameIdx = 0;
    let seekTimeout: ReturnType<typeof setTimeout> | null = null;

    const captureNext = () => {
      if (cancelled || frameIdx >= FRAME_COUNT) {
        if (!cancelled) {
          setFrames([...extractedFrames]);
          setIsExtracting(false);
        }
        cleanup();
        return;
      }

      const targetTime = frameIdx * interval;
      // Set a timeout in case seeked never fires
      seekTimeout = setTimeout(() => {
        console.warn(`[FrameTimeline] Seek timeout at frame ${frameIdx}, skipping`);
        frameIdx++;
        captureNext();
      }, 3000);

      video.currentTime = targetTime;
    };

    const onSeeked = () => {
      if (cancelled) return;
      if (seekTimeout) {
        clearTimeout(seekTimeout);
        seekTimeout = null;
      }

      try {
        ctx.drawImage(video, 0, 0, 120, 68);
        extractedFrames.push({
          time: frameIdx * interval,
          dataUrl: canvas.toDataURL("image/jpeg", 0.3),
        });
      } catch (e) {
        console.warn(`[FrameTimeline] Frame ${frameIdx} draw failed:`, e);
      }

      frameIdx++;

      // Update UI every 10 frames
      if (frameIdx % 10 === 0 && !cancelled) {
        setFrames([...extractedFrames]);
      }

      captureNext();
    };

    const onCanPlay = () => {
      if (!cancelled) captureNext();
    };

    const onError = () => {
      console.error("[FrameTimeline] Video load error");
      if (!cancelled) {
        setIsExtracting(false);
        setExtractionError(true);
      }
      cleanup();
    };

    const cleanup = () => {
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("error", onError);
      if (seekTimeout) clearTimeout(seekTimeout);
      video.src = "";
      video.load();
    };

    video.addEventListener("seeked", onSeeked);
    video.addEventListener("canplay", onCanPlay, { once: true });
    video.addEventListener("error", onError, { once: true });

    // Set source AFTER adding listeners
    video.src = videoUrl;

    return () => {
      cancelled = true;
      cleanup();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoUrl, duration]);

  const handleSeek = useCallback(
    (e: React.MouseEvent | React.TouchEvent) => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const pct = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
      onSeek(pct * duration);
    },
    [duration, onSeek]
  );

  const handlePointerDown = useCallback(
    (e: React.MouseEvent) => {
      isDragging.current = true;
      handleSeek(e);
    },
    [handleSeek]
  );

  const handlePointerMove = useCallback(
    (e: React.MouseEvent) => {
      if (!isDragging.current) return;
      handleSeek(e);
    },
    [handleSeek]
  );

  const handlePointerUp = useCallback(() => {
    isDragging.current = false;
  }, []);

  const playheadPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="studio-timeline">
      <div
        ref={containerRef}
        className="studio-timeline-strip"
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
      >
        {isExtracting ? (
          <div className="studio-timeline-loading">
            <div className="studio-timeline-loading-bar" />
            <span>
              Extracting frames...{" "}
              {frames.length > 0 && `(${frames.length})`}
            </span>
          </div>
        ) : frames.length > 0 ? (
          <>
            {frames.map((frame, i) => (
              <div
                key={i}
                className="studio-timeline-frame"
                title={formatTime(frame.time)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={frame.dataUrl}
                  alt={`Frame at ${formatTime(frame.time)}`}
                  draggable={false}
                />
              </div>
            ))}

            {/* Playhead */}
            <div
              className="studio-timeline-playhead"
              style={{ left: `${playheadPct}%` }}
            >
              <div className="studio-timeline-playhead-head" />
              <div className="studio-timeline-playhead-line" />
            </div>
          </>
        ) : extractionError ? (
          <div className="studio-timeline-empty">
            <span>Frame extraction unavailable for this video</span>
          </div>
        ) : (
          <TimeBarFallback
            duration={duration}
            currentTime={currentTime}
            onSeek={onSeek}
          />
        )}
      </div>
    </div>
  );
}

/**
 * Fallback: simple time bar with tick marks when frame extraction fails
 */
function TimeBarFallback({
  duration,
  currentTime,
  onSeek,
}: {
  duration: number;
  currentTime: number;
  onSeek: (time: number) => void;
}) {
  const ticks: number[] = [];
  const tickInterval = duration > 600 ? 60 : duration > 120 ? 30 : 10;
  for (let t = 0; t <= duration; t += tickInterval) {
    ticks.push(t);
  }

  const playheadPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <div className="studio-timeline-timebar">
      {ticks.map((t) => (
        <div
          key={t}
          className="studio-timeline-tick"
          style={{ left: `${(t / duration) * 100}%` }}
          onClick={() => onSeek(t)}
        >
          <div className="studio-timeline-tick-line" />
          <span className="studio-timeline-tick-label">{formatTime(t)}</span>
        </div>
      ))}

      {/* Playhead */}
      <div
        className="studio-timeline-playhead"
        style={{ left: `${playheadPct}%` }}
      >
        <div className="studio-timeline-playhead-head" />
        <div className="studio-timeline-playhead-line" />
      </div>
    </div>
  );
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}
