"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { CircleHelp, ShieldCheck, TriangleAlert } from "lucide-react";
import type { Caption } from "@/lib/caption-engine";
import { formatTimestamp } from "@/lib/caption-engine";
import { buildCaptionQualitySummary } from "@/lib/caption-quality";
import {
  enforceRealtimePlayback,
  readPresentedMediaTime,
} from "@/lib/media-sync";
import {
  type CaptionStyleConfig,
  GENERATION_DEFAULT_STYLE,
  CAPTION_ANIMATION_CSS,
} from "@/lib/caption-styles";
import { CaptionStylePanel } from "./CaptionStylePanel";
import { DraggableCaption } from "./DraggableCaption";
import { FrameTimeline } from "./FrameTimeline";

interface StudioEditorProps {
  captions: Caption[];
  videoUrl: string | null;
  onUpdateCaption: (index: number, text: string) => void;
  onDeleteCaption: (index: number) => void;
  onReset: () => void;
  onExport: (
    format: "srt" | "vtt" | "text" | "video",
    style: CaptionStyleConfig
  ) => void;
  isPremium?: boolean;
  qualityCoverage?: number;
  qualityWarnings?: string[];
}

type SidebarTab = "captions" | "settings";
type MobileTab = "preview" | "captions" | "styles";

function MobileTabs({
  activeTab,
  onChange,
}: {
  activeTab: MobileTab;
  onChange: (tab: MobileTab) => void;
}) {
  return (
    <div className="studio-mobile-tabs">
      {(["preview", "captions", "styles"] as const).map((tab) => (
        <button
          key={tab}
          onClick={() => onChange(tab)}
          className={`studio-mobile-tab ${activeTab === tab ? "active" : ""}`}
        >
          {tab === "preview" && (
            <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
          )}
          {tab === "captions" && (
            <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 0 1 1.037-.443 48.242 48.242 0 0 0 5.427-.63c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
            </svg>
          )}
          {tab === "styles" && (
            <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42" />
            </svg>
          )}
          <span className="capitalize">{tab}</span>
        </button>
      ))}
    </div>
  );
}

export function StudioEditor({
  captions,
  videoUrl,
  onUpdateCaption,
  onDeleteCaption,
  onReset,
  onExport,
  isPremium = false,
  qualityCoverage,
  qualityWarnings = [],
}: StudioEditorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const videoContainerRef = useRef<HTMLDivElement>(null);
  const exportBtnRef = useRef<HTMLButtonElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [videoAspectRatio, setVideoAspectRatio] = useState("16 / 9");
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSeeking, setIsSeeking] = useState(false);
  const [captionStyle, setCaptionStyle] =
    useState<CaptionStyleConfig>(GENERATION_DEFAULT_STYLE);
  const [activeSidebar, setActiveSidebar] = useState<SidebarTab>("captions");
  const [mobileTab, setMobileTab] = useState<MobileTab>("captions");
  const [isMuted, setIsMuted] = useState(false);
  const [volume, setVolume] = useState(1);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [captionKey, setCaptionKey] = useState(0);
  const prevCaptionRef = useRef<string | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [exportMenuPosition, setExportMenuPosition] = useState({
    top: 56,
    left: 12,
    width: 320,
  });
  const wasPlayingBeforeSeek = useRef(false);
  const seekingRef = useRef(false);
  const seekTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const reloadAttemptRef = useRef(0);
  const quality = buildCaptionQualitySummary(
    qualityCoverage,
    qualityWarnings
  );
  const QualityIcon =
    quality.level === "verified"
      ? ShieldCheck
      : quality.level === "review"
        ? TriangleAlert
        : CircleHelp;

  // ── Retry play with exponential backoff ────────────────────────────
  const retryPlay = useCallback(function playWithRetry(
    v: HTMLVideoElement,
    attempt = 0
  ) {
    const maxAttempts = 5;
    enforceRealtimePlayback(v);
    const playPromise = v.play();
    if (playPromise) {
      playPromise.catch((err) => {
        if (attempt < maxAttempts) {
          // Retry after increasing delay
          const delay = Math.min(100 * Math.pow(2, attempt), 2000);
          setTimeout(() => {
            if (v && v.paused) {
              playWithRetry(v, attempt + 1);
            }
          }, delay);
        } else {
          console.warn("[Video] Play failed after retries:", err.message);
          // Last resort: try muted — reflect it in the UI so the user can
          // un-mute from the volume control (never silently trap audio off).
          setIsMuted(true);
          v.muted = true;
          enforceRealtimePlayback(v);
          v.play().catch(() => {});
        }
      });
    }
  }, []);

  // ── Video event listeners ──────────────────────────────────────────
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let videoFrameRequest: number | null = null;
    let animationFrameRequest: number | null = null;

    const cancelFrameClock = () => {
      if (
        videoFrameRequest !== null &&
        typeof video.cancelVideoFrameCallback === "function"
      ) {
        video.cancelVideoFrameCallback(videoFrameRequest);
      }
      if (animationFrameRequest !== null) {
        cancelAnimationFrame(animationFrameRequest);
      }
      videoFrameRequest = null;
      animationFrameRequest = null;
    };

    const scheduleFrameClock = () => {
      cancelFrameClock();
      if (video.paused || video.ended) return;

      if (typeof video.requestVideoFrameCallback === "function") {
        const onVideoFrame: VideoFrameRequestCallback = (_now, metadata) => {
          if (!seekingRef.current) {
            setCurrentTime(readPresentedMediaTime(video, metadata));
          }
          if (!video.paused && !video.ended) {
            videoFrameRequest = video.requestVideoFrameCallback(onVideoFrame);
          }
        };
        videoFrameRequest = video.requestVideoFrameCallback(onVideoFrame);
        return;
      }

      const onAnimationFrame = () => {
        if (!seekingRef.current) setCurrentTime(video.currentTime);
        if (!video.paused && !video.ended) {
          animationFrameRequest = requestAnimationFrame(onAnimationFrame);
        }
      };
      animationFrameRequest = requestAnimationFrame(onAnimationFrame);
    };

    const onTime = () => {
      if (!seekingRef.current) setCurrentTime(video.currentTime);
    };
    const onDur = () => {
      enforceRealtimePlayback(video);
      setDuration(video.duration || 0);
      setCurrentTime(video.currentTime || 0);
      if (video.videoWidth && video.videoHeight) {
        setVideoAspectRatio(`${video.videoWidth} / ${video.videoHeight}`);
      }
    };
    const onPlay = () => {
      enforceRealtimePlayback(video);
      setIsPlaying(true);
      scheduleFrameClock();
    };
    const onPause = () => {
      cancelFrameClock();
      setCurrentTime(video.currentTime);
      setIsPlaying(false);
    };
    const onSeeking = () => {
      seekingRef.current = true;
      setIsSeeking(true);
    };
    const onSeeked = () => {
      seekingRef.current = false;
      setIsSeeking(false);
      setCurrentTime(video.currentTime);
      // Clear the timeout if seek completed normally
      if (seekTimeoutRef.current) {
        clearTimeout(seekTimeoutRef.current);
        seekTimeoutRef.current = null;
      }
      // Resume playing if it was playing before seek
      if (wasPlayingBeforeSeek.current) {
        wasPlayingBeforeSeek.current = false;
        retryPlay(video);
      }
    };
    const onCanPlay = () => {
      enforceRealtimePlayback(video);
      // If we were waiting to play after a seek, try now
      if (wasPlayingBeforeSeek.current) {
        wasPlayingBeforeSeek.current = false;
        retryPlay(video);
      }
    };
    const onRateChange = () => enforceRealtimePlayback(video);
    const onError = (e: Event) => {
      const mediaError = (e.target as HTMLVideoElement)?.error;
      // Use warn (NOT error) so Next.js's dev error overlay never pops up and
      // blocks the UI — a transient media read hiccup must not freeze buttons.
      console.warn(
        "[Video] Error:",
        mediaError?.code,
        mediaError?.message || ""
      );
      seekingRef.current = false;
      setIsSeeking(false);

      // Attempt a one-time recovery: a NETWORK/demuxer read error is often a
      // transient blob-read hiccup — reloading re-establishes the stream.
      const v = videoRef.current;
      if (v && reloadAttemptRef.current < 2) {
        reloadAttemptRef.current += 1;
        const t = v.currentTime || 0;
        try {
          v.load();
          const resume = () => {
            if (t) {
              try {
                v.currentTime = t;
              } catch {
                /* ignore */
              }
            }
            v.removeEventListener("loadedmetadata", resume);
          };
          v.addEventListener("loadedmetadata", resume);
        } catch {
          /* give up silently */
        }
      }
    };

    video.addEventListener("timeupdate", onTime);
    video.addEventListener("loadedmetadata", onDur);
    video.addEventListener("play", onPlay);
    video.addEventListener("pause", onPause);
    video.addEventListener("seeking", onSeeking);
    video.addEventListener("seeked", onSeeked);
    video.addEventListener("canplay", onCanPlay);
    video.addEventListener("ratechange", onRateChange);
    video.addEventListener("error", onError);

    enforceRealtimePlayback(video);
    if (video.readyState >= 1 && video.duration) {
      onDur();
    }
    if (!video.paused && !video.ended) {
      scheduleFrameClock();
    }

    return () => {
      cancelFrameClock();
      video.removeEventListener("timeupdate", onTime);
      video.removeEventListener("loadedmetadata", onDur);
      video.removeEventListener("play", onPlay);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("seeking", onSeeking);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("canplay", onCanPlay);
      video.removeEventListener("ratechange", onRateChange);
      video.removeEventListener("error", onError);
    };
  }, [videoUrl, retryPlay]);

  // ── Active caption detection ───────────────────────────────────────
  const currentCaption = captions.find(
    (c) => currentTime >= c.start && currentTime <= c.end
  );

  useEffect(() => {
    const newText = currentCaption?.text || null;
    if (prevCaptionRef.current !== newText) {
      prevCaptionRef.current = newText;
      setCaptionKey((k) => k + 1);
    }
  }, [currentCaption]);

  useEffect(() => {
    if (!currentCaption) return;
    const el = document.getElementById(`studio-cap-${currentCaption.index}`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [currentCaption]);

  const togglePlay = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      retryPlay(v);
    } else {
      v.pause();
    }
  }, [retryPlay]);

  // ── Keep the <video>'s muted/volume in sync with the UI control ──────
  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = isMuted;
    v.volume = volume;
  }, [isMuted, volume, videoUrl]);

  // Reset the media-recovery counter whenever a fresh video is loaded.
  useEffect(() => {
    reloadAttemptRef.current = 0;
  }, [videoUrl]);

  const toggleMute = useCallback(() => {
    setIsMuted((m) => {
      const next = !m;
      // Un-muting at zero volume would still be silent — bump it up.
      if (!next && volume === 0) setVolume(1);
      return next;
    });
  }, [volume]);

  const handleVolumeChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const vol = parseFloat(e.target.value);
      setVolume(vol);
      setIsMuted(vol === 0);
    },
    []
  );

  const seekTo = useCallback(
    (time: number) => {
      const v = videoRef.current;
      if (!v) return;

      // Remember if video was playing
      wasPlayingBeforeSeek.current = !v.paused;
      if (!v.paused) v.pause();

      // Set current time
      v.currentTime = time;
      setCurrentTime(time);

      // Safety timeout: if seeked event never fires (common with large blobs),
      // force resume after 3 seconds
      if (seekTimeoutRef.current) clearTimeout(seekTimeoutRef.current);
      seekTimeoutRef.current = setTimeout(() => {
        seekingRef.current = false;
        setIsSeeking(false);
        if (wasPlayingBeforeSeek.current) {
          wasPlayingBeforeSeek.current = false;
          retryPlay(v);
        }
      }, 3000);
    },
    [retryPlay]
  );

  const handleScrubStart = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    wasPlayingBeforeSeek.current = !v.paused;
    if (!v.paused) v.pause();
  }, []);

  const handleScrubChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const t = parseFloat(e.target.value);
    setCurrentTime(t);
    const v = videoRef.current;
    if (v) v.currentTime = t;
  }, []);

  const handleScrubEnd = useCallback(() => {
    const v = videoRef.current;
    if (!v) return;
    if (wasPlayingBeforeSeek.current) {
      // Wait a tiny bit for the browser to process the seek
      setTimeout(() => {
        if (v && v.paused) {
          retryPlay(v);
        }
      }, 100);
    }
  }, [retryPlay]);

  const handlePositionChange = useCallback((x: number, y: number) => {
    setCaptionStyle((prev) => ({
      ...prev,
      positionX: Math.round(x * 10) / 10,
      positionY: Math.round(y * 10) / 10,
    }));
  }, []);

  const updateExportMenuPosition = useCallback(() => {
    const rect = exportBtnRef.current?.getBoundingClientRect();
    if (!rect || typeof window === "undefined") return;
    const width = Math.min(320, window.innerWidth - 24);
    const left = Math.min(
      window.innerWidth - width - 12,
      Math.max(12, rect.right - width)
    );
    const top = Math.min(window.innerHeight - 12, rect.bottom + 8);
    setExportMenuPosition({ top, left, width });
  }, []);

  const toggleExportMenu = useCallback(() => {
    if (!showExportMenu) updateExportMenuPosition();
    setShowExportMenu((open) => !open);
  }, [showExportMenu, updateExportMenuPosition]);

  useEffect(() => {
    if (!showExportMenu) return;
    window.addEventListener("resize", updateExportMenuPosition);
    window.addEventListener("scroll", updateExportMenuPosition, true);
    return () => {
      window.removeEventListener("resize", updateExportMenuPosition);
      window.removeEventListener("scroll", updateExportMenuPosition, true);
    };
  }, [showExportMenu, updateExportMenuPosition]);

  const handleVideoAreaClick = useCallback(
    (e: React.MouseEvent) => {
      const target = e.target as HTMLElement;
      if (
        target === videoRef.current ||
        target.classList.contains("studio-video-container")
      ) {
        togglePlay();
      }
    },
    [togglePlay]
  );

  return (
    <div className="studio-root">
      {/* ── Top Bar ──────────────────────────────────────────────────── */}
      <header className="studio-topbar">
        <div className="studio-topbar-left">
          <button onClick={onReset} className="studio-back-btn">
            <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
            </svg>
            <span className="hidden sm:inline">Back to Projects</span>
          </button>
        </div>

        <div className="studio-topbar-center">
          <span className="studio-project-title">Caption Editor</span>
        </div>

        <div className="studio-topbar-right">
          <div className="relative" style={{ position: 'relative' }}>
            <button
              ref={exportBtnRef}
              id="export-btn"
              onClick={toggleExportMenu}
              className="studio-export-btn"
            >
              <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
              </svg>
              Export / Publish
              <svg className={`size-3 transition-transform ${showExportMenu ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="m19.5 8.25-7.5 7.5-7.5-7.5" />
              </svg>
            </button>

            {showExportMenu && createPortal(
              <>
                {/* Backdrop to close */}
                <div
                  style={{ position: 'fixed', inset: 0, zIndex: 99998, background: 'rgba(0,0,0,0.15)' }}
                  onClick={() => setShowExportMenu(false)}
                />
                {/* Dropdown — rendered via portal, above everything */}
                <div
                  style={{
                    position: 'fixed',
                    top: exportMenuPosition.top,
                    left: exportMenuPosition.left,
                    zIndex: 99999,
                    width: exportMenuPosition.width,
                    maxWidth: 'calc(100vw - 24px)',
                    maxHeight: 'calc(100vh - 72px)',
                    overflowY: 'auto',
                    background: '#fff',
                    border: '1px solid rgba(0,0,0,0.1)',
                    borderRadius: 14,
                    padding: 8,
                    boxShadow: '0 12px 40px rgba(0,0,0,0.18), 0 2px 8px rgba(0,0,0,0.08)',
                    fontFamily: 'var(--font-sans), system-ui, -apple-system, sans-serif',
                  }}
                >
                  {/* ── Video Export Section ────────────────────────── */}
                  <div style={{ padding: '4px 10px 8px', fontSize: 10, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Video Export
                  </div>

                  {/* Standard Quality — available to all */}
                  <button
                    onClick={() => {
                      setShowExportMenu(false);
                      onExport("video", captionStyle);
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      width: '100%',
                      padding: '12px 12px',
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 500,
                      color: '#fff',
                      background: 'linear-gradient(135deg, #10b981, #059669)',
                      border: 'none',
                      cursor: 'pointer',
                      textAlign: 'left',
                      boxShadow: '0 2px 8px rgba(16, 185, 129, 0.3)',
                    }}
                  >
                    <svg style={{ width: 20, height: 20, flexShrink: 0 }} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
                    </svg>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600 }}>Export Video (Standard)</div>
                      <div style={{ fontSize: 11, opacity: 0.85, marginTop: 2 }}>
                        Original quality with burned-in captions
                      </div>
                    </div>
                    {!isPremium && (
                      <span style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, background: 'rgba(255,255,255,0.2)', padding: '2px 8px', borderRadius: 20, whiteSpace: 'nowrap' }}>
                        <svg style={{ width: 10, height: 10 }} fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z" />
                        </svg>
                        Upgrade
                      </span>
                    )}
                  </button>

                  {/* 4K Export — premium only */}
                  <button
                    onClick={() => {
                      setShowExportMenu(false);
                      if (!isPremium) {
                        onExport("video", captionStyle); // Will show upgrade prompt
                      } else {
                        onExport("video", captionStyle);
                      }
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      width: '100%',
                      padding: '12px 12px',
                      marginTop: 6,
                      borderRadius: 10,
                      fontSize: 13,
                      fontWeight: 500,
                      color: isPremium ? '#fff' : '#888',
                      background: isPremium
                        ? 'linear-gradient(135deg, #8b5cf6, #6d28d9)'
                        : '#f5f5f5',
                      border: isPremium ? 'none' : '1px solid #e5e5e5',
                      cursor: 'pointer',
                      textAlign: 'left',
                      boxShadow: isPremium ? '0 2px 8px rgba(139, 92, 246, 0.3)' : 'none',
                    }}
                  >
                    <svg style={{ width: 20, height: 20, flexShrink: 0 }} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
                    </svg>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}>
                        Export Video (4K Ultra HD)
                        <span style={{
                          fontSize: 9,
                          fontWeight: 700,
                          background: isPremium ? 'rgba(255,255,255,0.2)' : 'linear-gradient(135deg, #8b5cf6, #6d28d9)',
                          color: '#fff',
                          padding: '2px 6px',
                          borderRadius: 4,
                          letterSpacing: '0.03em',
                        }}>
                          PRO
                        </span>
                      </div>
                      <div style={{ fontSize: 11, opacity: 0.7, marginTop: 2 }}>
                        {isPremium ? '4K resolution with premium quality' : 'Upgrade to Pro for 4K exports'}
                      </div>
                    </div>
                  </button>

                  {/* Divider */}
                  <div style={{ height: 1, background: '#eee', margin: '10px 8px' }} />

                  {/* ── Caption Files Section ──────────────────────── */}
                  <div style={{ padding: '4px 10px 6px', fontSize: 10, fontWeight: 600, color: '#999', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    Caption Files
                  </div>

                  {[
                    { format: 'srt' as const, label: 'Download SRT', desc: 'SubRip subtitle file' },
                    { format: 'vtt' as const, label: 'Download VTT', desc: 'WebVTT subtitle file' },
                    { format: 'text' as const, label: 'Copy All Text', desc: 'Copy captions to clipboard' },
                  ].map((item) => (
                    <button
                      key={item.format}
                      onClick={() => { setShowExportMenu(false); onExport(item.format, captionStyle); }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 10,
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: 8,
                        fontSize: 13,
                        fontWeight: 500,
                        color: '#444',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        textAlign: 'left',
                      }}
                      onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.background = '#f5f5f5'; }}
                      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.background = 'none'; }}
                    >
                      <svg style={{ width: 16, height: 16, flexShrink: 0, color: '#888' }} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                        {item.format === 'text' ? (
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9.75a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
                        ) : (
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
                        )}
                      </svg>
                      <div>
                        <div>{item.label}</div>
                        <div style={{ fontSize: 11, color: '#999', marginTop: 1 }}>{item.desc}</div>
                      </div>
                    </button>
                  ))}
                </div>
              </>,
              document.body
            )}
          </div>
        </div>
      </header>

      {/* ── Main Content ─────────────────────────────────────────────── */}
      <div className="studio-body">
        {/* Left Sidebar (desktop) */}
        <nav className="studio-sidebar">
          <button
            onClick={() => setActiveSidebar("captions")}
            className={`studio-sidebar-btn ${activeSidebar === "captions" ? "active" : ""}`}
            title="Captions"
          >
            <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.087.16 2.185.283 3.293.369V21l4.076-4.076a1.526 1.526 0 0 1 1.037-.443 48.242 48.242 0 0 0 5.427-.63c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
            </svg>
            <span>Captions</span>
          </button>
          <button
            onClick={() => setActiveSidebar("settings")}
            className={`studio-sidebar-btn ${activeSidebar === "settings" ? "active" : ""}`}
            title="Settings"
          >
            <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.325.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.431l-1.003.827c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.955.26 1.43l-1.298 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.47 6.47 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.281c-.09.543-.56.94-1.11.94h-2.594c-.55 0-1.019-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.431l1.004-.827c.292-.24.437-.613.43-.991a6.932 6.932 0 0 1 0-.255c.007-.38-.138-.751-.43-.992l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.086.22-.128.332-.183.582-.495.644-.869l.214-1.28Z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
            </svg>
            <span>Settings</span>
          </button>
        </nav>

        {/* Center: Video + Timeline + Captions */}
        <main className="studio-center">
          {/* Video Preview */}
          <div className="studio-video-wrap">
            <div
              ref={videoContainerRef}
              className="studio-video-container"
              onClick={handleVideoAreaClick}
              style={{ aspectRatio: videoAspectRatio }}
            >
              {videoUrl ? (
                <>
                  <video
                    ref={videoRef}
                    src={videoUrl}
                    className="studio-video"
                    playsInline
                    preload="auto"
                    onClick={(e) => {
                      e.stopPropagation();
                      togglePlay();
                    }}
                  />
                  {currentCaption && (
                    <DraggableCaption
                      text={currentCaption.text}
                      start={currentCaption.start}
                      end={currentCaption.end}
                      currentTime={currentTime}
                      style={captionStyle}
                      captionKey={captionKey}
                      onPositionChange={handlePositionChange}
                      containerRef={videoContainerRef}
                    />
                  )}

                  {/* Play overlay when paused */}
                  {!isPlaying && (
                    <div
                      className="studio-play-overlay"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                      }}
                    >
                      <div className="studio-play-overlay-btn">
                        <svg className="size-8" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                  )}

                  {/* Seeking indicator */}
                  {isSeeking && (
                    <div className="studio-seeking-indicator">
                      <div className="size-5 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                    </div>
                  )}
                </>
              ) : (
                <div className="studio-video-empty">No video loaded</div>
              )}
            </div>
          </div>

          {/* Playback Controls */}
          <div className="studio-controls">
            <button onClick={togglePlay} className="studio-play-btn">
              {isPlaying ? (
                <svg className="size-5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg className="size-5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </button>
            <span className="studio-time">
              {formatTimestamp(currentTime)} / {formatTimestamp(duration)}
            </span>

            {/* Volume / mute control */}
            <div className="studio-volume" title={isMuted ? "Unmute" : "Mute"}>
              <button
                type="button"
                onClick={toggleMute}
                className="studio-volume-btn"
                aria-label={isMuted ? "Unmute" : "Mute"}
              >
                {isMuted || volume === 0 ? (
                  <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 9.75 19.5 12m0 0 2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                  </svg>
                ) : (
                  <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19.114 5.636a9 9 0 0 1 0 12.728M16.463 8.288a5.25 5.25 0 0 1 0 7.424M6.75 8.25l4.72-4.72a.75.75 0 0 1 1.28.53v15.88a.75.75 0 0 1-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.009 9.009 0 0 1 2.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75Z" />
                  </svg>
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={isMuted ? 0 : volume}
                onChange={handleVolumeChange}
                className="studio-volume-slider"
                aria-label="Volume"
              />
            </div>

            <div className="studio-scrubber-wrap">
              <input
                type="range"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onMouseDown={handleScrubStart}
                onTouchStart={handleScrubStart}
                onChange={handleScrubChange}
                onMouseUp={handleScrubEnd}
                onTouchEnd={handleScrubEnd}
                className="studio-scrubber"
              />
            </div>
          </div>

          {/* Frame Timeline */}
          {videoUrl && duration > 0 && (
            <FrameTimeline
              videoUrl={videoUrl}
              duration={duration}
              currentTime={currentTime}
              onSeek={(t) => seekTo(t)}
            />
          )}

          <MobileTabs activeTab={mobileTab} onChange={setMobileTab} />

          {/* Caption List */}
          <div className={`studio-caption-list ${mobileTab === "captions" ? "mobile-visible" : ""}`}>
            <div className="studio-caption-list-header">
              <h3>Captions ({captions.length})</h3>
              <div
                className={`studio-quality-status ${quality.level}`}
                title={quality.detail}
                aria-label={`${quality.label}. ${quality.detail}`}
              >
                <QualityIcon aria-hidden="true" size={14} strokeWidth={2} />
                <span>{quality.label}</span>
              </div>
            </div>
            <div className="studio-caption-items">
              {captions.map((caption) => (
                <div
                  key={caption.index}
                  id={`studio-cap-${caption.index}`}
                  data-caption-index={caption.index}
                  data-caption-start={caption.start}
                  data-caption-end={caption.end}
                  className={`studio-caption-item ${
                    currentCaption?.index === caption.index ? "active" : ""
                  }`}
                >
                  <button
                    className="studio-caption-time"
                    onClick={() => seekTo(caption.start)}
                  >
                    <svg className="size-3" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z" />
                    </svg>
                    {formatTimestamp(caption.start)} → {formatTimestamp(caption.end)}
                  </button>

                  <div className="studio-caption-actions">
                    <button
                      onClick={() =>
                        setEditingIndex(
                          editingIndex === caption.index ? null : caption.index
                        )
                      }
                      className={`studio-caption-action-btn ${editingIndex === caption.index ? "editing" : ""}`}
                    >
                      <svg className="size-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Zm0 0L19.5 7.125" />
                      </svg>
                    </button>
                    <button
                      onClick={() => onDeleteCaption(caption.index)}
                      className="studio-caption-action-btn delete"
                    >
                      <svg className="size-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18 18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>

                  {editingIndex === caption.index ? (
                    <textarea
                      value={caption.text}
                      onChange={(e) => onUpdateCaption(caption.index, e.target.value)}
                      onBlur={() => setEditingIndex(null)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault();
                          setEditingIndex(null);
                        }
                      }}
                      autoFocus
                      rows={2}
                      className="studio-caption-edit"
                    />
                  ) : (
                    <p
                      className="studio-caption-text"
                      onClick={() => setEditingIndex(caption.index)}
                    >
                      {caption.text}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </main>

        {/* Right Panel: Styles */}
        <aside className={`studio-right ${mobileTab === "styles" ? "mobile-visible" : ""}`}>
          <CaptionStylePanel
            style={captionStyle}
            onStyleChange={setCaptionStyle}
          />
        </aside>
      </div>

      {/* Caption animation CSS */}
      <style jsx global>
        {CAPTION_ANIMATION_CSS}
      </style>
    </div>
  );
}
