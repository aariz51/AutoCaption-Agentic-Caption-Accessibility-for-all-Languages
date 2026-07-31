"use client";

import { useCallback } from "react";
import type { Caption } from "@/lib/caption-engine";
import { generateSRT, generateVTT } from "@/lib/caption-engine";

interface CaptionExporterProps {
  captions: Caption[];
  disabled?: boolean;
}

export function CaptionExporter({ captions, disabled }: CaptionExporterProps) {
  const downloadFile = useCallback(
    (content: string, filename: string, mimeType: string) => {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    []
  );

  const handleDownloadSRT = useCallback(() => {
    const srt = generateSRT(captions);
    downloadFile(srt, "captions.srt", "text/plain");
  }, [captions, downloadFile]);

  const handleDownloadVTT = useCallback(() => {
    const vtt = generateVTT(captions);
    downloadFile(vtt, "captions.vtt", "text/vtt");
  }, [captions, downloadFile]);

  const handleCopyAll = useCallback(async () => {
    const text = captions.map((c) => c.text).join("\n");
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback
      const textarea = document.createElement("textarea");
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
    }
  }, [captions]);

  const isDisabled = disabled || captions.length === 0;

  return (
    <div
      className="flex w-full flex-col gap-4 rounded-[20px] border border-[var(--ink-200)] bg-white p-5"
      style={{
        boxShadow: "rgba(190, 210, 235, 0.3) 0px 0px 60px 0px",
      }}
    >
      <h3
        className="text-[18px] font-normal text-[var(--ink-800)]"
        style={{ fontFamily: "var(--font-serif)" }}
      >
        Export Captions
      </h3>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {/* SRT Download */}
        <button
          type="button"
          onClick={handleDownloadSRT}
          disabled={isDisabled}
          className="flex items-center gap-3 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 py-3 text-left transition-all hover:border-[var(--ink-400)] hover:bg-[var(--ink-75)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex size-10 items-center justify-center rounded-lg bg-[var(--ink-800)] text-white">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-medium text-[var(--ink-800)]">
              Download SRT
            </span>
            <span className="text-[11px] text-[var(--ink-400)]">
              SubRip format
            </span>
          </div>
        </button>

        {/* VTT Download */}
        <button
          type="button"
          onClick={handleDownloadVTT}
          disabled={isDisabled}
          className="flex items-center gap-3 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 py-3 text-left transition-all hover:border-[var(--ink-400)] hover:bg-[var(--ink-75)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex size-10 items-center justify-center rounded-lg bg-[var(--ink-600)] text-white">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-medium text-[var(--ink-800)]">
              Download VTT
            </span>
            <span className="text-[11px] text-[var(--ink-400)]">
              WebVTT format
            </span>
          </div>
        </button>

        {/* Copy All */}
        <button
          type="button"
          onClick={handleCopyAll}
          disabled={isDisabled}
          className="flex items-center gap-3 rounded-xl border border-[var(--ink-200)] bg-[rgb(248,250,251)] px-4 py-3 text-left transition-all hover:border-[var(--ink-400)] hover:bg-[var(--ink-75)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <div className="flex size-10 items-center justify-center rounded-lg bg-[var(--ink-400)] text-white">
            <svg className="size-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0 0 13.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 0 1-.75.75H9.75a.75.75 0 0 1-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 0 1 1.927-.184" />
            </svg>
          </div>
          <div className="flex flex-col">
            <span className="text-[14px] font-medium text-[var(--ink-800)]">
              Copy Text
            </span>
            <span className="text-[11px] text-[var(--ink-400)]">
              Plain text to clipboard
            </span>
          </div>
        </button>
      </div>

      {captions.length > 0 && (
        <p className="text-center text-[12px] text-[var(--ink-400)]">
          {captions.length} captions ready for export
        </p>
      )}
    </div>
  );
}
