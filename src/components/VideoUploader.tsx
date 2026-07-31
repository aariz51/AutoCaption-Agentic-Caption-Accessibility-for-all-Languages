"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { ACCEPTED_VIDEO_TYPES, MAX_FILE_SIZE_MB } from "@/lib/caption-engine";
import { PlusIcon } from "@/components/icons";

interface VideoUploaderProps {
  onFileSelected: (file: File) => void;
  videoUrl: string | null;
  disabled?: boolean;
}

export function VideoUploader({
  onFileSelected,
  videoUrl,
  disabled,
}: VideoUploaderProps) {
  const [preview, setPreview] = useState<string | null>(videoUrl);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      setError(null);
      const url = URL.createObjectURL(file);
      setPreview(url);
      setFileName(file.name);
      setFileSize(`${(file.size / (1024 * 1024)).toFixed(1)} MB`);
      onFileSelected(file);
    },
    [onFileSelected]
  );

  const onDropRejected = useCallback(
    (fileRejections: { file: File; errors: readonly { code: string; message: string }[] }[]) => {
      const rejection = fileRejections[0];
      if (!rejection) return;

      const errorCode = rejection.errors[0]?.code;
      if (errorCode === "file-too-large") {
        const sizeMB = (rejection.file.size / (1024 * 1024)).toFixed(0);
        setError(`File too large (${sizeMB}MB). Maximum is ${MAX_FILE_SIZE_MB}MB.`);
      } else if (errorCode === "file-invalid-type") {
        setError("Unsupported format. Use MP4, MOV, WebM, AVI, or MKV.");
      } else {
        setError(rejection.errors[0]?.message || "File rejected");
      }
    },
    []
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected,
    accept: ACCEPTED_VIDEO_TYPES,
    maxFiles: 1,
    maxSize: MAX_FILE_SIZE_MB * 1024 * 1024,
    disabled,
    noClick: true,
  });

  const openPicker = useCallback(() => {
    if (disabled) return;
    open();
  }, [disabled, open]);

  const handleRootClick = useCallback(() => {
    if (preview) return;
    openPicker();
  }, [openPicker, preview]);

  return (
    <div
      className="relative z-[1] flex w-full flex-col gap-4 rounded-[20px] border border-[var(--ink-200)] bg-white p-3"
      style={{
        boxShadow: "rgba(190, 210, 235, 0.45) 0px 0px 80px 0px",
        backdropFilter: "blur(50px)",
      }}
    >
      <div
        {...getRootProps({
          onClick: handleRootClick,
          role: "button",
          tabIndex: disabled ? -1 : 0,
        })}
        className={`relative flex w-full flex-col items-center justify-center gap-3 rounded-[12px] transition-all duration-200 ${
          disabled
            ? "cursor-not-allowed opacity-60"
            : "cursor-pointer hover:bg-[rgb(240,245,248)]"
        } ${
          isDragActive
            ? "border-[var(--ink-400)] bg-[rgb(232,239,242)]"
            : "bg-[rgb(248,250,251)]"
        } ${preview ? "h-[280px]" : "h-[263px]"}`}
        style={{
          border: isDragActive
            ? "2px solid var(--ink-400)"
            : "1.5px dashed rgba(208, 214, 215, 0.8)",
        }}
      >
        <input {...getInputProps()} />

        {preview ? (
          <div className="relative h-full w-full overflow-hidden rounded-[10px]">
            <video
              src={preview}
              className="h-full w-full object-contain"
              muted
              playsInline
              preload="metadata"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/60 to-transparent p-3 pt-8">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] font-medium text-white drop-shadow">
                  {fileName}
                </span>
                <span className="text-[11px] text-white/70">{fileSize}</span>
              </div>
              {!disabled && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    openPicker();
                  }}
                  className="rounded-full bg-white/20 px-3 py-1 text-[12px] text-white backdrop-blur-sm transition-colors hover:bg-white/30"
                >
                  Change
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="relative mb-1 h-[96px] w-[72px]">
              <div
                className="absolute right-0 top-1 h-[92px] w-[66px] -rotate-6 rounded-lg"
                style={{
                  backgroundColor: isDragActive
                    ? "rgb(200, 220, 230)"
                    : "rgb(226, 233, 236)",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                }}
              />
              <div
                className="absolute left-0 top-0 flex h-[92px] w-[66px] items-center justify-center rounded-lg"
                style={{
                  backgroundColor: isDragActive
                    ? "rgb(210, 230, 240)"
                    : "rgb(232, 239, 242)",
                  color: "rgb(159, 165, 167)",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.04)",
                }}
              >
                <PlusIcon className="size-6" aria-hidden />
              </div>
            </div>
            <span className="text-[14px] font-normal text-[var(--ink-800)]">
              {isDragActive
                ? "Drop your video here"
                : "Import or drag your video"}
            </span>
            <span className="text-[12px] text-[var(--ink-400)]">
              MP4, MOV, WebM, AVI, MKV • Up to 1GB
            </span>
          </>
        )}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-xl bg-red-50 px-4 py-2.5 text-[13px] text-red-600">
          <svg className="size-4 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
          </svg>
          {error}
        </div>
      )}
    </div>
  );
}
