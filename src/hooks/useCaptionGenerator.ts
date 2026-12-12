/**
 * useCaptionGenerator — Orchestrates the full caption generation pipeline
 *
 * Flow (parallel):
 *   Pipeline A: extractAudio → transcribe → translate → captions done
 *   Pipeline B: compressVideo → upload to Supabase Storage
 *
 * Both run simultaneously after user clicks "Generate"
 */

"use client";

import { useState, useCallback, useRef } from "react";
import type { Caption, ProcessingStage, LanguageSpan } from "@/lib/caption-engine";
import { clientTranscribe } from "@/lib/client-transcribe";
import { analyzeAudio, type AudioAnalysis } from "@/lib/audio-analysis";
import { createClient } from "@/lib/supabase/client";
import { canUploadVideoUnmodified } from "@/lib/media-sync";
import {
  mergeUnreadableAdjacentCaptions,
  removeAdjacentDuplicateCaptions,
} from "@/lib/source-caption-track";

export interface CaptionGeneratorState {
  stage: ProcessingStage;
  progress: number;
  message: string;
  videoFile: File | null;
  videoUrl: string | null;
  captions: Caption[];
  detectedLanguage: string;
  targetLanguage: string;
  duration: number;
  coverage?: number;
  warnings: string[];
  error: string | null;
  uploadProgress: number; // 0-100 for Supabase upload
  uploadStatus: "idle" | "compressing" | "uploading" | "done" | "error";
}

const INITIAL_STATE: CaptionGeneratorState = {
  stage: "idle",
  progress: 0,
  message: "",
  videoFile: null,
  videoUrl: null,
  captions: [],
  detectedLanguage: "",
  targetLanguage: "english",
  duration: 0,
  coverage: undefined,
  warnings: [],
  error: null,
  uploadProgress: 0,
  uploadStatus: "idle",
};

export function useCaptionGenerator() {
  const [state, setState] = useState<CaptionGeneratorState>(INITIAL_STATE);
  const abortRef = useRef<AbortController | null>(null);

  const updateState = useCallback(
    (updates: Partial<CaptionGeneratorState>) => {
      setState((prev) => ({ ...prev, ...updates }));
    },
    []
  );

  const setStage = useCallback(
    (stage: ProcessingStage, progress: number, message: string) => {
      updateState({ stage, progress, message });
    },
    [updateState]
  );

  // ── Step 1: Set video file ─────────────────────────────────────────

  const setVideoFile = useCallback(
    (file: File) => {
      const url = URL.createObjectURL(file);

      // Get actual video duration
      const tempVideo = document.createElement("video");
      tempVideo.preload = "metadata";
      tempVideo.src = url;
      tempVideo.onloadedmetadata = () => {
        updateState({ duration: tempVideo.duration || 0 });
        console.log(`[Video] Duration: ${tempVideo.duration?.toFixed(1)}s`);
      };

      updateState({
        videoFile: file,
        videoUrl: url,
        stage: "idle",
        error: null,
        captions: [],
        coverage: undefined,
        warnings: [],
        uploadProgress: 0,
        uploadStatus: "idle",
      });

      // Robustness: a URL created directly from a File streams lazily from the
      // ORIGINAL file on disk — if that file is moved/deleted mid-session the
      // <video> throws "FFmpegDemuxer: data source error" and playback dies.
      // Re-back the editor's video with an IN-MEMORY blob copy (which survives
      // the source file changing) for reasonably-sized videos.
      const MEM_COPY_LIMIT = 300 * 1024 * 1024; // 300MB
      if (file.size <= MEM_COPY_LIMIT) {
        file
          .arrayBuffer()
          .then((buf) => {
            const memBlob = new Blob([buf], { type: file.type || "video/mp4" });
            const memUrl = URL.createObjectURL(memBlob);
            setState((prev) => {
              // Only swap if this is still the active video.
              if (prev.videoFile !== file) {
                URL.revokeObjectURL(memUrl);
                return prev;
              }
              if (prev.videoUrl) URL.revokeObjectURL(prev.videoUrl);
              return { ...prev, videoUrl: memUrl };
            });
          })
          .catch((err) => {
            console.warn("[Video] In-memory backing failed (using file URL):", err);
          });
      }
    },
    [updateState]
  );

  // ── Step 2: Set target language ────────────────────────────────────

  const setTargetLanguage = useCallback(
    (lang: string) => {
      updateState({ targetLanguage: lang });
    },
    [updateState]
  );

  // ── Step 3: Generate captions + upload to Supabase (PARALLEL) ──────

  const generateCaptions = useCallback(async () => {
    const { videoFile, targetLanguage, duration: videoDuration } = state;
    if (!videoFile) {
      updateState({ error: "No video file selected" });
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      window.location.assign("/sign-in?redirect=/caption");
      return;
    }

    abortRef.current = new AbortController();

    // Track last upload update to throttle
    let lastUploadUpdate = 0;

    try {
      // ── PARALLEL: Start both pipelines simultaneously ──────────
      setStage("extracting", 0, "Preparing audio and video...");

      // Pipeline A: Caption Generation (extract audio → transcribe → translate)
      const captionPipeline = runCaptionPipeline(
        videoFile,
        targetLanguage,
        videoDuration,
        abortRef.current.signal,
        setStage
      );

      // Pipeline B: Upload to Supabase — returns the stored URL
      // (it no longer writes its own history row; a single record is written
      // below once captions are ready, avoiding duplicate history entries).
      // Throttle status updates to prevent an infinite re-render loop.
      const uploadPipeline = runUploadPipeline(
        videoFile,
        (status, progress) => {
          const now = Date.now();
          if (status === "done" || status === "error" || now - lastUploadUpdate > 500) {
            lastUploadUpdate = now;
            setState((prev) => ({ ...prev, uploadStatus: status, uploadProgress: progress }));
          }
        }
      );

      // Wait for BOTH pipelines — captions is the critical path
      const [captionResult, uploadResult] = await Promise.all([
        captionPipeline,
        uploadPipeline.catch((err) => {
          console.error("[Upload] Pipeline error (non-fatal):", err);
          setState((prev) => ({ ...prev, uploadStatus: "error" }));
          return null as UploadResult | null;
        }),
      ]);

      if (captionResult) {
        updateState({
          captions: captionResult.captions,
          detectedLanguage: captionResult.detectedLanguage,
          duration: captionResult.duration,
          coverage: captionResult.coverage,
          warnings: captionResult.warnings ?? [],
          stage: "done",
          progress: 100,
          message: `Generated ${captionResult.captions.length} captions`,
        });

        // Save ONE history record (video + captions together).
        try {
          const supabase = (await import("@/lib/supabase/client")).createClient();
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await supabase.from("projects").insert({
              user_id: user.id,
              project_name: state.videoFile?.name?.replace(/\.[^.]+$/, "").substring(0, 100) || "Untitled",
              project_type: "video",
              status: "completed",
              duration_seconds: Math.round(captionResult.duration),
              language: state.targetLanguage,
              original_video_url: uploadResult?.videoUrl || null,
              video_size_mb: uploadResult?.videoSizeMb ?? null,
              metadata: {
                captions: captionResult.captions,
                detectedLanguage: captionResult.detectedLanguage,
                targetLanguage: state.targetLanguage,
                captionCount: captionResult.captions.length,
                coverage: captionResult.coverage ?? null,
                languageSpans: captionResult.languageSpans ?? null,
                warnings: captionResult.warnings ?? [],
              },
            });
            console.log("[History] Saved project to Supabase");
          }
        } catch (err) {
          console.warn("[History] Failed to save:", err);
        }
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        updateState({ stage: "idle", error: null, message: "Cancelled" });
      } else {
        const message =
          error instanceof Error ? error.message : "An error occurred";
        updateState({ stage: "error", error: message, message });
      }
    }
  }, [state, setStage, updateState]);

  // ── Update a single caption ────────────────────────────────────────

  const updateCaption = useCallback(
    (index: number, text: string) => {
      setState((prev) => ({
        ...prev,
        captions: prev.captions.map((c) =>
          c.index === index ? { ...c, text } : c
        ),
      }));
    },
    []
  );

  // ── Delete a caption ───────────────────────────────────────────────

  const deleteCaption = useCallback(
    (index: number) => {
      setState((prev) => ({
        ...prev,
        captions: prev.captions
          .filter((c) => c.index !== index)
          .map((c, i) => ({ ...c, index: i + 1 })),
      }));
    },
    []
  );

  // ── Cancel processing ──────────────────────────────────────────────

  const cancel = useCallback(() => {
    abortRef.current?.abort();
    updateState({ stage: "idle", progress: 0, message: "", uploadStatus: "idle" });
  }, [updateState]);

  // ── Reset everything ───────────────────────────────────────────────

  const reset = useCallback(() => {
    abortRef.current?.abort();
    if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
    setState(INITIAL_STATE);
  }, [state.videoUrl]);

  // ── Restore from saved session ─────────────────────────────────────

  const restoreFromSession = useCallback(
    (
      captions: Caption[],
      videoUrl: string,
      videoBlob: Blob,
      targetLanguage: string,
      quality?: { coverage?: number; warnings?: string[] }
    ) => {
      // Create a File-like object from the blob for consistency
      const file = new File([videoBlob], "restored_video", {
        type: videoBlob.type || "video/mp4",
      });

      setState({
        ...INITIAL_STATE,
        captions,
        videoFile: file,
        videoUrl,
        targetLanguage,
        stage: "done",
        progress: 100,
        message: `Restored ${captions.length} captions`,
        coverage: quality?.coverage,
        warnings: quality?.warnings ?? [],
      });

      console.log(
        `[Generator] Restored: ${captions.length} captions, ${targetLanguage}`
      );
    },
    []
  );

  return {
    ...state,
    setVideoFile,
    setTargetLanguage,
    generateCaptions,
    updateCaption,
    deleteCaption,
    cancel,
    reset,
    restoreFromSession,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// PIPELINE A: CAPTION GENERATION
// ═══════════════════════════════════════════════════════════════════════

interface CaptionResult {
  captions: Caption[];
  detectedLanguage: string;
  duration: number;
  coverage?: number;
  languageSpans?: LanguageSpan[];
  warnings?: string[];
}

async function runCaptionPipeline(
  videoFile: File,
  targetLanguage: string,
  videoDuration: number,
  signal: AbortSignal,
  setStage: (stage: ProcessingStage, progress: number, message: string) => void
): Promise<CaptionResult> {
  // Extract audio and detect speech regions.
  setStage("extracting", 10, "Extracting audio from video...");

  let audioBlob: Blob;
  let analysis: AudioAnalysis = { speechRegions: [], duration: 0, speechRatio: 0, ok: false };
  try {
    const extracted = await extractAudioFromVideo(videoFile, videoDuration, (p) => {
      setStage("extracting", 10 + Math.round(p * 75), "Extracting audio...");
    });
    audioBlob = extracted.audioBlob;
    analysis = extracted.analysis;
    setStage("extracting", 90, "Audio extracted successfully");
  } catch (err) {
    // extractAudioFromVideo now always resolves, but just in case:
    console.warn("[Audio] Extraction failed, sending original file:", err);
    audioBlob = videoFile;
  }

  // Report detected speech.
  if (analysis.ok) {
    setStage(
      "analyzing",
      100,
      `Detected ${analysis.speechRegions.length} speech regions ` +
        `(${Math.round(analysis.speechRatio * 100)}% speech)`
    );
  }

  console.log(
    `[Audio] Ready: ${(audioBlob.size / (1024 * 1024)).toFixed(1)}MB, type: ${audioBlob.type}, ` +
      `VAD: ${analysis.ok ? `${analysis.speechRegions.length} regions` : "unavailable"}`
  );

  // Transcribe small client-created audio windows.
  setStage("transcribing", 0, "Starting AI transcription...");

  const transcribeResult = await clientTranscribe(
    audioBlob,
    videoDuration,
    analysis.speechRegions,
    signal,
    (stage, progress, message) => {
      if (stage === "transcribing") setStage("transcribing", progress, message);
      else if (stage === "verifying") setStage("verifying", progress, message);
    }
  );

  const rawCaptions: Caption[] = transcribeResult.captions;
  const detectedLanguage: string = transcribeResult.detectedLanguage;
  const duration: number = transcribeResult.duration;

  setStage(
    "verifying",
    100,
    `Verified ${rawCaptions.length} segments` +
      (transcribeResult.coverage !== undefined
        ? ` (${Math.round(transcribeResult.coverage * 100)}% coverage)`
        : "")
  );

  setStage("translating", 0, `Translating to ${targetLanguage}...`);

  const translateRes = await fetch("/api/translate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ captions: rawCaptions, targetLanguage }),
    signal,
  });
  if (!translateRes.ok) {
    const err = await translateRes.json().catch(() => ({}));
    throw new Error(
      (err as { error?: string }).error ||
        `Translation failed (${translateRes.status})`
    );
  }
  const translateData = await translateRes.json();
  const translatedCaptions = mergeUnreadableAdjacentCaptions(
    removeAdjacentDuplicateCaptions(translateData.data.captions as Caption[])
  );

  setStage("translating", 100, "Translation complete");

  return {
    captions: translatedCaptions,
    detectedLanguage,
    duration,
    coverage: transcribeResult.coverage,
    languageSpans: transcribeResult.languageSpans,
    warnings: (transcribeResult.warnings || []).filter(
      (warning) => !warning.includes("implausible speech rate")
    ),
  };
}

// ═══════════════════════════════════════════════════════════════════════
// PIPELINE B: UPLOAD TO SUPABASE
// ═══════════════════════════════════════════════════════════════════════

type UploadStatusCallback = (
  status: "compressing" | "uploading" | "done" | "error",
  progress: number
) => void;

interface UploadResult {
  videoUrl?: string;
  videoSizeMb?: number;
}

async function runUploadPipeline(
  videoFile: File,
  onStatus: UploadStatusCallback
): Promise<UploadResult> {
  const supabase = createClient();

  // Get user
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    throw new Error("Not authenticated");
  }

  // MediaRecorder records elapsed wall time. Accelerating its source to make
  // compression finish sooner changes the stored timeline and breaks caption
  // synchronization. Preserve the source bytes whenever storage accepts them.
  const SUPABASE_MAX_SIZE = 50 * 1024 * 1024; // 50MB
  const videoSizeMb = parseFloat((videoFile.size / (1024 * 1024)).toFixed(2));
  if (!canUploadVideoUnmodified(videoFile.size, SUPABASE_MAX_SIZE)) {
    console.warn(
      `[Upload] Skipping — file is ${(videoFile.size / (1024 * 1024)).toFixed(0)}MB, exceeds 50MB Supabase limit`
    );
    onStatus("done", 100);
    return { videoSizeMb }; // Skip upload, captions still work fine
  }

  onStatus("uploading", 0);

  // ── Upload to Supabase Storage ──────────────────────────────────
  const ext = videoFile.name.split(".").pop() || "mp4";
  const fileName = `${user.id}/${Date.now()}_${videoFile.name.replace(/[^a-zA-Z0-9._-]/g, "_").substring(0, 50)}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("videos")
    .upload(fileName, videoFile, {
      contentType: videoFile.type || "video/mp4",
      upsert: false,
    });

  if (uploadError) {
    console.warn("[Upload] Supabase upload error (non-fatal):", uploadError.message);
    onStatus("done", 100);
    return { videoSizeMb }; // Non-fatal — captions still work
  }

  // Get the video URL (the single history row is written by the caller once
  // captions are ready — no project insert here, to avoid duplicate entries).
  const { data: urlData } = supabase.storage
    .from("videos")
    .getPublicUrl(fileName);

  onStatus("done", 100);
  console.log("[Upload] Video stored to Supabase ✓");
  return { videoUrl: urlData?.publicUrl || fileName, videoSizeMb };
}

// ═══════════════════════════════════════════════════════════════════════
// AUDIO EXTRACTION (Web Audio API → WAV)
// ═══════════════════════════════════════════════════════════════════════

interface ExtractResult {
  audioBlob: Blob;
  analysis: AudioAnalysis;
}

const EMPTY_ANALYSIS: AudioAnalysis = {
  speechRegions: [],
  duration: 0,
  speechRatio: 0,
  ok: false,
};

async function extractAudioFromVideo(
  videoFile: File,
  videoDuration: number,
  onProgress: (progress: number) => void
): Promise<ExtractResult> {
  return new Promise<ExtractResult>((resolve) => {
    const video = document.createElement("video");
    video.muted = true;
    video.preload = "metadata";

    const blobUrl = URL.createObjectURL(videoFile);
    video.src = blobUrl;

    video.onloadedmetadata = async () => {
      try {
        const audioContext = new AudioContext({ sampleRate: 16000 });
        const arrayBuffer = await videoFile.arrayBuffer();

        onProgress(0.3);

        const audioBuffer = await audioContext.decodeAudioData(arrayBuffer);

        onProgress(0.6);

        // L2: Voice Activity Detection on the decoded mono samples.
        let analysis: AudioAnalysis = EMPTY_ANALYSIS;
        try {
          const samples = audioBuffer.getChannelData(0);
          analysis = analyzeAudio(
            samples,
            audioBuffer.sampleRate,
            videoDuration || video.duration
          );
        } catch (vadErr) {
          console.warn("[Audio] VAD failed, continuing without it:", vadErr);
        }

        onProgress(0.85);

        // Convert AudioBuffer to WAV Blob
        const wavBlob = audioBufferToWav(audioBuffer);

        onProgress(1.0);
        URL.revokeObjectURL(blobUrl);
        await audioContext.close();
        resolve({ audioBlob: wavBlob, analysis });
      } catch (err) {
        URL.revokeObjectURL(blobUrl);
        // If Web Audio API fails, fall back to sending the original file
        // clientTranscribe handles chunking, so large files are OK
        console.warn("[Audio] Extraction failed, using original file:", err);
        resolve({ audioBlob: videoFile, analysis: EMPTY_ANALYSIS });
      }
    };

    video.onerror = () => {
      URL.revokeObjectURL(blobUrl);
      // Don't reject — use the original video file as fallback
      console.warn("[Audio] Video element failed to load, using original file");
      resolve({ audioBlob: videoFile, analysis: EMPTY_ANALYSIS });
    };
  });
}

function audioBufferToWav(buffer: AudioBuffer): Blob {
  const numChannels = 1; // Mono
  const sampleRate = buffer.sampleRate;
  const format = 1; // PCM
  const bitDepth = 16;

  const samples = buffer.getChannelData(0);
  const byteRate = sampleRate * numChannels * (bitDepth / 8);
  const blockAlign = numChannels * (bitDepth / 8);
  const dataSize = samples.length * (bitDepth / 8);

  const wavBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(wavBuffer);

  // WAV header
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, format, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, byteRate, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, bitDepth, true);
  writeString(view, 36, "data");
  view.setUint32(40, dataSize, true);

  // PCM samples
  const offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
  }

  return new Blob([wavBuffer], { type: "audio/wav" });
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}
