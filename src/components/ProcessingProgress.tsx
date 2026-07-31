"use client";

import type { ProcessingStage } from "@/lib/caption-engine";

interface ProcessingProgressProps {
  stage: ProcessingStage;
  progress: number;
  message: string;
  uploadStatus?: "idle" | "compressing" | "uploading" | "done" | "error";
  uploadProgress?: number;
}

const STEPS = [
  { key: "extracting", label: "Audio", icon: "🎵" },
  { key: "analyzing", label: "Analyzing", icon: "📊" },
  { key: "transcribing", label: "Transcribing", icon: "🎤" },
  { key: "verifying", label: "Verifying", icon: "✅" },
  { key: "translating", label: "Translating", icon: "🌐" },
  { key: "polishing", label: "Polishing", icon: "✨" },
] as const;

export function ProcessingProgress({
  stage,
  progress,
  message,
  uploadStatus = "idle",
  uploadProgress = 0,
}: ProcessingProgressProps) {
  const currentStepIndex = STEPS.findIndex((s) => s.key === stage);

  return (
    <div
      className="relative z-[1] flex w-full flex-col gap-8 rounded-[24px] border border-[var(--ink-200)] bg-white px-8 py-10"
      style={{
        boxShadow: "rgba(190, 210, 235, 0.45) 0px 0px 80px 0px",
      }}
    >
      {/* Steps indicator */}
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2">
        {STEPS.map((step, idx) => {
          const isActive = step.key === stage;
          const isComplete = currentStepIndex > idx || stage === "done";
          const isPending = currentStepIndex < idx && stage !== "done";

          return (
            <div key={step.key} className="flex items-center gap-2">
              <div
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-medium transition-all duration-500 ${
                  isActive
                    ? "bg-[var(--ink-800)] text-white shadow-lg"
                    : isComplete
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-[var(--ink-75)] text-[var(--ink-400)]"
                }`}
              >
                {isComplete && !isActive ? (
                  <svg
                    className="size-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2.5}
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M4.5 12.75l6 6 9-13.5"
                    />
                  </svg>
                ) : (
                  <span>{step.icon}</span>
                )}
                <span className={isPending ? "opacity-50" : ""}>
                  {step.label}
                </span>
              </div>
              {idx < STEPS.length - 1 && (
                <div
                  className={`h-[2px] w-8 transition-colors duration-500 ${
                    currentStepIndex > idx || stage === "done"
                      ? "bg-emerald-400"
                      : "bg-[var(--ink-200)]"
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Main progress area */}
      <div className="flex flex-col items-center gap-6">
        {/* Animated progress ring */}
        <div className="relative flex size-32 items-center justify-center">
          <svg className="absolute size-full -rotate-90" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="var(--ink-100)"
              strokeWidth="6"
            />
            <circle
              cx="50"
              cy="50"
              r="42"
              fill="none"
              stroke="var(--ink-800)"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={`${2 * Math.PI * 42}`}
              strokeDashoffset={`${2 * Math.PI * 42 * (1 - progress / 100)}`}
              className="transition-[stroke-dashoffset] duration-500 ease-out"
            />
          </svg>
          <span className="text-[28px] font-medium tabular-nums text-[var(--ink-800)]">
            {Math.round(progress)}%
          </span>
        </div>

        {/* Stage label */}
        <div className="flex flex-col items-center gap-1.5">
          <p className="text-[16px] font-medium text-[var(--ink-800)]">
            {stage === "done"
              ? "Captions Ready! ✨"
              : stage === "error"
                ? "Something went wrong"
                : message || "Processing..."}
          </p>
          {stage !== "done" && stage !== "error" && (
            <div className="flex items-center gap-1.5">
              <span className="inline-flex size-1.5 animate-pulse rounded-full bg-[var(--ink-400)]" />
              <span className="inline-flex size-1.5 animate-pulse rounded-full bg-[var(--ink-400)]" style={{ animationDelay: "200ms" }} />
              <span className="inline-flex size-1.5 animate-pulse rounded-full bg-[var(--ink-400)]" style={{ animationDelay: "400ms" }} />
            </div>
          )}
        </div>
      </div>

      {/* Upload Status (parallel pipeline) */}
      {uploadStatus !== "idle" && (
        <div className="mx-auto flex w-full max-w-[400px] flex-col gap-2 rounded-xl border border-[var(--ink-100)] bg-[rgb(248,250,251)] p-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="flex items-center gap-2 font-medium text-[var(--ink-600)]">
              <svg className="size-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15a4.5 4.5 0 0 0 4.5 4.5H18a3.75 3.75 0 0 0 1.332-7.257 3 3 0 0 0-3.758-3.848 5.25 5.25 0 0 0-10.233 2.33A4.502 4.502 0 0 0 2.25 15Z" />
              </svg>
              {uploadStatus === "compressing"
                ? "Compressing video..."
                : uploadStatus === "uploading"
                  ? "Uploading to cloud..."
                  : uploadStatus === "done"
                    ? "Video saved ✓"
                    : "Upload failed"}
            </span>
            <span className="tabular-nums text-[var(--ink-400)]">
              {uploadStatus === "done" ? "100%" : `${Math.round(uploadProgress)}%`}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--ink-200)]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                uploadStatus === "done"
                  ? "bg-emerald-500"
                  : uploadStatus === "error"
                    ? "bg-red-400"
                    : "bg-[var(--ink-600)]"
              }`}
              style={{
                width: `${uploadStatus === "done" ? 100 : uploadProgress}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Done state */}
      {stage === "done" && (
        <div className="flex items-center justify-center">
          <div className="flex items-center gap-2 rounded-full bg-emerald-50 px-4 py-2 text-[14px] font-medium text-emerald-600">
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
                d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z"
              />
            </svg>
            <span>All captions generated successfully</span>
          </div>
        </div>
      )}
    </div>
  );
}
