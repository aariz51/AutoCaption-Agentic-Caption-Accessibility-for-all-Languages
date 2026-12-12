"use client";

import { useCallback, useEffect, useState, useRef } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { PageBackground } from "@/components/PageBackground";
import { VideoUploader } from "@/components/VideoUploader";
import { LanguageSelector } from "@/components/LanguageSelector";
import { ProcessingProgress } from "@/components/ProcessingProgress";
import { StudioEditor } from "@/components/StudioEditor";
import { PaywallModal } from "@/components/PaywallModal";
import { CaptionGuideLinks } from "@/components/CaptionGuideLinks";
import { useCaptionGenerator } from "@/hooks/useCaptionGenerator";
import { getLanguageById } from "@/lib/caption-engine";
import type { CaptionStyleConfig } from "@/lib/caption-styles";
import {
  saveSession,
  restoreSession,
  clearSession,
  hasSession,
} from "@/lib/session-persistence";
import { createClient as createBrowserClient } from "@/lib/supabase/client";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import Link from "next/link";

// Read a video's pixel dimensions (for correct server-side subtitle sizing).
function getVideoDimensions(url: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const v = document.createElement("video");
    v.preload = "metadata";
    v.muted = true;
    v.onloadedmetadata = () =>
      resolve({ w: v.videoWidth || 1280, h: v.videoHeight || 720 });
    v.onerror = () => resolve({ w: 1280, h: 720 });
    v.src = url;
  });
}

const EXPORT_MAX_BYTES = 50 * 1024 * 1024; // Supabase per-file limit
const supportedLanguageText =
  "AutoCaption supports 40+ target languages, including Roman Urdu, Hindi, Arabic, Persian, Spanish, French, and English.";

const captionFaqItems = [
  {
    question: "How do I auto caption a video?",
    answer:
      "Upload your video, choose the caption language, generate the timed draft, review the words and line breaks, then export the subtitle file or styled video you need.",
  },
  {
    question: "How does the AI caption generator work?",
    answer:
      "Upload a video, choose a target caption language, and AutoCaption creates a timestamped caption track you can review before export.",
  },
  {
    question: "Can I generate captions for free?",
    answer:
      "Yes. You can generate and preview captions for free. The Free plan includes one export, and paid plans unlock more exports without the free-plan watermark.",
  },
  {
    question: "Can I edit the captions before downloading?",
    answer:
      "Yes. After generation, you can correct caption text, adjust timing, choose a style, and then export the finished subtitle workflow.",
  },
  {
    question: "Which caption files can I export?",
    answer:
      "AutoCaption supports common subtitle exports including SRT and VTT, plus text and styled video export options shown in the editor.",
  },
  {
    question: "Does AutoCaption support multilingual videos?",
    answer: `Yes. ${supportedLanguageText}`,
  },
];

function CaptionStructuredData() {
  const pageUrl = `${SITE_URL}/caption`;
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "SoftwareApplication",
      name: `${SITE_NAME} AI Caption Generator`,
      applicationCategory: "MultimediaApplication",
      applicationSubCategory: "Captioning Software",
      operatingSystem: "Web",
      url: pageUrl,
      description:
        "Browser-based AI caption generator for uploading video, generating editable timed captions, reviewing line breaks, styling captions, and exporting SRT or VTT files.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        availability: "https://schema.org/InStock",
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: captionFaqItems.map((item) => ({
        "@type": "Question",
        name: item.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: item.answer,
        },
      })),
    },
  ];

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

function CaptionSeoHelp() {
  return (
    <section className="mt-16 grid gap-10 rounded-[28px] border border-[var(--ink-200)] bg-white/85 p-6 shadow-sm backdrop-blur-sm md:p-8">
      <div>
        <h2 className="font-serif text-[28px] leading-tight text-[var(--ink-800)] md:text-[36px]">
          Generate, edit, and export video captions.
        </h2>
        <p className="mt-4 text-[15px] leading-[1.7] text-[var(--ink-600)]">
          AutoCaption is built for creators and teams who need a practical caption
          workflow: upload the video, generate timestamped subtitles, review the
          transcript, style the captions, and export files for publishing. For a
          language-specific workflow, use the{" "}
          <Link
            href="/roman-urdu-caption-generator"
            className="font-medium underline decoration-[var(--ink-300)] underline-offset-4"
          >
            Roman Urdu caption generator
          </Link>
          .
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {[
          ["Upload", "Start from a browser upload without installing desktop editing software."],
          ["Review", "Fix names, slang, mixed-language phrases, and line breaks before export."],
          ["Export", "Download subtitle files such as SRT or VTT, or use the editor export options."],
        ].map(([heading, body]) => (
          <article
            key={heading}
            className="rounded-[18px] border border-[var(--ink-100)] bg-white p-5"
          >
            <h3 className="text-[16px] font-semibold text-[var(--ink-800)]">
              {heading}
            </h3>
            <p className="mt-2 text-[14px] leading-[1.6] text-[var(--ink-500)]">
              {body}
            </p>
          </article>
        ))}
      </div>

      <div>
        <h2 className="font-serif text-[26px] leading-tight text-[var(--ink-800)]">
          AI caption generator questions
        </h2>
        <div className="mt-5 divide-y divide-[var(--ink-100)] border-y border-[var(--ink-100)]">
          {captionFaqItems.map((item) => (
            <article key={item.question} className="py-5">
              <h3 className="text-[16px] font-semibold text-[var(--ink-800)]">
                {item.question}
              </h3>
              <p className="mt-2 text-[14px] leading-[1.65] text-[var(--ink-500)]">
                {item.answer}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CaptionPage() {
  const generator = useCaptionGenerator();
  const [restoringSession, setRestoringSession] = useState(false);
  const [exportProgress, setExportProgress] = useState<number | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);
  const exportAbortRef = useRef(false);
  const [isPremium, setIsPremium] = useState(false);
  const [paywall, setPaywall] = useState<{ open: boolean; message?: string }>({
    open: false,
  });

  // ── Load subscription entitlement (also after returning from checkout) ──
  const refreshSubscription = useCallback(async () => {
    try {
      const res = await fetch("/api/subscription");
      if (!res.ok) return;
      const data = await res.json();
      setIsPremium(!!data.canExport);
    } catch {
      /* non-fatal: default to non-premium (paywalled) */
    }
  }, []);

  useEffect(() => {
    refreshSubscription();
    // If we just came back from a successful checkout, refresh again shortly
    // (gives the Stripe webhook a moment to land) and clean up the URL.
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("payment") === "success") {
        setTimeout(refreshSubscription, 2500);
        window.history.replaceState({}, "", "/caption");
      }
    }
  }, [refreshSubscription]);

  // ── Restore session on page load ────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const hasSaved = await hasSession();
        if (!hasSaved || cancelled) {
          setRestoringSession(false);
          return;
        }

        const session = await restoreSession();
        if (session && !cancelled) {
          // Create blob URL for the video
          const videoUrl = URL.createObjectURL(session.videoBlob);
          generator.restoreFromSession(
            session.captions,
            videoUrl,
            session.videoBlob,
            session.targetLanguage,
            { coverage: session.coverage, warnings: session.warnings }
          );
        }
      } catch (err) {
        console.warn("[Session] Restore failed:", err);
      }
      if (!cancelled) setRestoringSession(false);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Save session when captions are generated ────────────────────────
  useEffect(() => {
    if (
      generator.stage === "done" &&
      generator.captions.length > 0 &&
      generator.videoFile
    ) {
      saveSession(
        generator.captions,
        generator.videoFile,
        generator.targetLanguage,
        { coverage: generator.coverage, warnings: generator.warnings }
      ).catch(() => {});
    }
  }, [
    generator.stage,
    generator.captions,
    generator.videoFile,
    generator.targetLanguage,
    generator.coverage,
    generator.warnings,
  ]);

  const isProcessing =
    generator.stage === "extracting" ||
    generator.stage === "analyzing" ||
    generator.stage === "transcribing" ||
    generator.stage === "verifying" ||
    generator.stage === "translating" ||
    generator.stage === "polishing";

  const showEditor = generator.stage === "done" && generator.captions.length > 0;
  const selectedLangName =
    getLanguageById(generator.targetLanguage)?.name || generator.targetLanguage;

  const handleExport = useCallback(
    async (
      format: "srt" | "vtt" | "text" | "video",
      style: CaptionStyleConfig
    ) => {
      // ── VIDEO: rendered ENTIRELY on the server (bypass-proof) ───────
      // Flow: cheap entitlement pre-check → upload source to storage →
      // /api/export/render burns captions server-side + consumes a credit →
      // download the finished MP4 via a short-lived signed URL. The browser
      // never produces the paid artifact.
      if (format === "video") {
        if (!generator.videoUrl || !generator.videoFile) {
          setExportError("No video loaded to export.");
          return;
        }

        // 1. Cheap pre-check (no credit consumed) so we don't upload for free
        //    users. 402 → paywall.
        let pre: Response;
        try {
          pre = await fetch("/api/export/authorize", { method: "POST" });
        } catch {
          setExportError("Could not reach the server. Try again.");
          return;
        }
        if (pre.status === 402) {
          const data = await pre.json().catch(() => ({}));
          setPaywall({ open: true, message: data.error });
          return;
        }
        if (pre.status === 401) {
          setPaywall({ open: true, message: "Please sign in to export." });
          return;
        }
        if (!pre.ok) {
          setExportError("Export authorization failed. Try again.");
          return;
        }

        const file = generator.videoFile;
        if (file.size > EXPORT_MAX_BYTES) {
          setExportError(
            "This video is too large for protected export (max 50 MB). Use a shorter or lower-resolution clip."
          );
          return;
        }

        setExportProgress(0);
        setExportError(null);

        try {
          const dims = await getVideoDimensions(generator.videoUrl);
          setExportProgress(8);

          const supabase = createBrowserClient();
          const {
            data: { user },
          } = await supabase.auth.getUser();
          if (!user) {
            setPaywall({ open: true, message: "Please sign in to export." });
            setExportProgress(null);
            return;
          }

          // 2. Upload the source video to the user's storage folder.
          const ext =
            (file.name.split(".").pop() || "mp4").replace(/[^a-z0-9]/gi, "") ||
            "mp4";
          const storagePath = `${user.id}/export-src/${Date.now()}.${ext}`;
          const { error: upErr } = await supabase.storage
            .from("videos")
            .upload(storagePath, file, {
              contentType: file.type || "video/mp4",
              upsert: true,
            });
          if (upErr) throw new Error(`Upload failed: ${upErr.message}`);
          setExportProgress(40);

          // 3. Server renders + gates + consumes the credit.
          const res = await fetch("/api/export/render", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              storagePath,
              captions: generator.captions,
              width: dims.w,
              height: dims.h,
              style,
            }),
          });
          if (res.status === 402) {
            const data = await res.json().catch(() => ({}));
            setPaywall({ open: true, message: data.error });
            setExportProgress(null);
            return;
          }
          if (!res.ok) {
            const data = await res.json().catch(() => ({}));
            throw new Error(data.error || "Server render failed");
          }
          setExportProgress(92);

          const { url } = await res.json();
          refreshSubscription();

          // 4. Download the finished, server-rendered file.
          const a = document.createElement("a");
          a.href = url;
          a.download = "captioned-video.mp4";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setExportProgress(100);
          setTimeout(() => setExportProgress(null), 800);
        } catch (err) {
          console.error("[Export] Failed:", err);
          setExportError(err instanceof Error ? err.message : "Export failed");
          setExportProgress(null);
        }
        return;
      }

      // ── SUBTITLES (srt/vtt/text): server generates + gates + consumes ──
      try {
        const res = await fetch("/api/export", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ captions: generator.captions, format }),
        });

        if (res.status === 402) {
          const data = await res.json().catch(() => ({}));
          setPaywall({ open: true, message: data.error });
          return;
        }
        if (res.status === 401) {
          setPaywall({ open: true, message: "Please sign in to export." });
          return;
        }
        if (!res.ok) {
          setExportError("Export failed. Try again.");
          return;
        }
        refreshSubscription();

        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download =
          format === "text" ? "captions.txt" : `captions.${format}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error("[Export] Failed:", err);
        setExportError(err instanceof Error ? err.message : "Export failed");
      }
    },
    [generator.captions, generator.videoFile, generator.videoUrl, refreshSubscription]
  );

  const handleReset = useCallback(() => {
    clearSession().catch(() => {});
    generator.reset();
  }, [generator]);

  // ── Loading state while restoring ──────────────────────────────────
  if (restoringSession) {
    return (
      <>
        <SiteHeader />
        <main
          className="relative min-h-screen flex items-center justify-center"
          style={{ backgroundColor: "var(--surface-page)" }}
        >
          <div className="flex flex-col items-center gap-3">
            <div className="size-8 animate-spin rounded-full border-2 border-[var(--ink-200)] border-t-[var(--ink-800)]" />
            <p className="text-[14px] text-[var(--ink-500)]">Loading editor...</p>
          </div>
        </main>
      </>
    );
  }

  // ── Studio Editor (full-screen dark mode) ──────────────────────────
  if (showEditor) {
    return (
      <>
        <StudioEditor
          captions={generator.captions}
          videoUrl={generator.videoUrl}
          onUpdateCaption={generator.updateCaption}
          onDeleteCaption={generator.deleteCaption}
          onReset={handleReset}
          onExport={handleExport}
          isPremium={isPremium}
          qualityCoverage={generator.coverage}
          qualityWarnings={generator.warnings}
        />

        <PaywallModal
          open={paywall.open}
          message={paywall.message}
          onClose={() => setPaywall({ open: false })}
        />

        {/* Export Progress Overlay */}
        {exportProgress !== null && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" }}>
            <div className="rounded-2xl bg-white p-8 shadow-2xl" style={{ minWidth: 340 }}>
              <div className="flex flex-col items-center gap-4">
                <div className="size-10 animate-spin rounded-full border-3 border-gray-200 border-t-blue-500" />
                <h3 className="text-lg font-semibold text-gray-800">Exporting Video...</h3>
                <p className="text-sm text-gray-500">Rendering captions onto video frames</p>
                <div className="w-full rounded-full bg-gray-200 h-2.5">
                  <div
                    className="rounded-full bg-blue-500 h-2.5 transition-all duration-300"
                    style={{ width: `${exportProgress}%` }}
                  />
                </div>
                <span className="text-sm font-medium text-gray-600">{exportProgress}%</span>
                <button
                  onClick={() => { exportAbortRef.current = true; setExportProgress(null); }}
                  className="mt-2 px-4 py-2 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Export Error */}
        {exportError && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center"
            style={{ background: "rgba(0,0,0,0.6)" }}>
            <div className="rounded-2xl bg-white p-8 shadow-2xl" style={{ minWidth: 340 }}>
              <div className="flex flex-col items-center gap-4">
                <div className="flex size-12 items-center justify-center rounded-full bg-red-100">
                  <svg className="size-6 text-red-500" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
                  </svg>
                </div>
                <h3 className="text-lg font-semibold text-gray-800">Export Failed</h3>
                <p className="text-sm text-gray-500 text-center">{exportError}</p>
                <button
                  onClick={() => setExportError(null)}
                  className="mt-2 px-6 py-2 rounded-lg bg-gray-900 text-white text-sm font-medium hover:bg-gray-700 transition-colors"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  // ── Upload / Language / Generate flow ──────────────────────────────
  return (
    <>
      <CaptionStructuredData />
      <SiteHeader />
      <main className="relative min-h-screen" style={{ backgroundColor: "var(--surface-page)" }}>
        <PageBackground />

        <div className="relative mx-auto max-w-[900px] px-4 pb-20 pt-[120px] md:pt-[140px]">
          {/* Page Header */}
          <div className="mb-8 text-center">
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-1.5 text-[13px] text-[var(--ink-500)] transition-opacity hover:opacity-70"
            >
              <svg
                className="size-4"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18"
                />
              </svg>
              Back to Home
            </Link>
            <h1 className="font-serif text-[32px] leading-[1.2] tracking-[-0.015em] text-[var(--ink-800)] md:text-[44px]">
              AI Caption Generator for Video
            </h1>
            <p className="mx-auto mt-3 max-w-[520px] text-[16px] leading-[1.5] text-[var(--ink-500)]">
              Start free in the browser. Upload a video, choose your language,
              generate editable captions, review timing, and export SRT or VTT
              subtitle files. Supports 40+ languages.
            </p>
          </div>

          {/* Step Flow */}
          <div className="flex flex-col gap-8">
            {/* ── Step 1: Upload Video ─────────────────────────────── */}
            {!isProcessing && (
              <section>
                <StepLabel number={1} label="Upload your video" />
                <VideoUploader
                  onFileSelected={generator.setVideoFile}
                  videoUrl={generator.videoUrl}
                  disabled={isProcessing}
                />
              </section>
            )}

            {/* ── Step 2: Choose Language ──────────────────────────── */}
            {generator.videoFile && !isProcessing && (
              <section>
                <StepLabel number={2} label="Choose caption language" />
                <div
                  className="rounded-[20px] border border-[var(--ink-200)] bg-white p-5"
                  style={{
                    boxShadow: "rgba(190, 210, 235, 0.45) 0px 0px 80px 0px",
                  }}
                >
                  <LanguageSelector
                    selectedLanguage={generator.targetLanguage}
                    onSelect={generator.setTargetLanguage}
                    disabled={isProcessing}
                  />
                </div>
              </section>
            )}

            {/* ── Generate Button ──────────────────────────────────── */}
            {generator.videoFile && !isProcessing && (
              <div className="flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={generator.generateCaptions}
                  className="flex h-[56px] w-full max-w-[400px] items-center justify-center gap-2.5 rounded-2xl bg-[var(--ink-800)] text-[16px] font-medium text-white transition-all hover:bg-[var(--ink-900)] hover:shadow-xl active:scale-[0.98]"
                >
                  <svg
                    className="size-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9.813 15.904 9 18.75l-.813-2.846a4.5 4.5 0 0 0-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 0 0 3.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 0 0 3.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 0 0-3.09 3.09ZM18.259 8.715 18 9.75l-.259-1.035a3.375 3.375 0 0 0-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 0 0 2.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 0 0 2.455 2.456L21.75 6l-1.036.259a3.375 3.375 0 0 0-2.455 2.456ZM16.894 20.567 16.5 21.75l-.394-1.183a2.25 2.25 0 0 0-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 0 0 1.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 0 0 1.423 1.423l1.183.394-1.183.394a2.25 2.25 0 0 0-1.423 1.423Z"
                    />
                  </svg>
                  Generate {selectedLangName} Captions
                </button>

                {generator.error && (
                  <p className="max-w-[400px] text-center text-[13px] text-red-500">
                    {generator.error}
                  </p>
                )}

                <p className="text-center text-[12px] text-[var(--ink-400)]">
                  AI will auto-detect all spoken languages and translate to{" "}
                  {selectedLangName}
                </p>
              </div>
            )}

            {/* ── Processing State ─────────────────────────────────── */}
            {isProcessing && (
              <section>
                <ProcessingProgress
                  stage={generator.stage}
                  progress={generator.progress}
                  message={generator.message}
                  uploadStatus={generator.uploadStatus}
                  uploadProgress={generator.uploadProgress}
                />

                <div className="mt-4 flex justify-center">
                  <button
                    type="button"
                    onClick={generator.cancel}
                    className="rounded-xl border border-[var(--ink-200)] px-6 py-2.5 text-[13px] font-medium text-[var(--ink-600)] transition-all hover:bg-[var(--ink-75)]"
                  >
                    Cancel
                  </button>
                </div>
              </section>
            )}
          </div>

          <CaptionSeoHelp />
          <CaptionGuideLinks />
        </div>
      </main>
    </>
  );
}

function StepLabel({ number, label }: { number: number; label: string }) {
  return (
    <div className="mb-3 flex items-center gap-2.5">
      <span className="flex size-6 items-center justify-center rounded-full bg-[var(--ink-800)] text-[12px] font-medium text-white">
        {number}
      </span>
      <span className="text-[14px] font-medium tracking-wide text-[var(--ink-600)]">
        {label}
      </span>
    </div>
  );
}
