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
import {
  comprehendVideo,
  verifyAndRepairCaptions,
  applyGlossaryFuzzyFix,
  type VideoContext,
} from "@/lib/semantic-agents";
import { createClient } from "@/lib/supabase/client";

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

    abortRef.current = new AbortController();

    // Track last upload update to throttle
    let lastUploadUpdate = 0;

    try {
      // ── PARALLEL: Start both pipelines simultaneously ──────────
      setStage("extracting", 0, "Preparing audio & compressing video...");

      // Pipeline A: Caption Generation (extract audio → transcribe → translate)
      const captionPipeline = runCaptionPipeline(
        videoFile,
        targetLanguage,
        videoDuration,
        abortRef.current.signal,
        setStage
      );

      // Pipeline B: Compress + Upload to Supabase — returns the stored URL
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
                videoContext: captionResult.context
                  ? {
                      summary: captionResult.context.summary,
                      domain: captionResult.context.domain,
                      sourceLanguages: captionResult.context.sourceLanguages,
                      glossary: captionResult.context.glossary,
                    }
                  : null,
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
      targetLanguage: string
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
  context?: VideoContext;
}

async function runCaptionPipeline(
  videoFile: File,
  targetLanguage: string,
  videoDuration: number,
  signal: AbortSignal,
  setStage: (stage: ProcessingStage, progress: number, message: string) => void
): Promise<CaptionResult> {
  // ── L1-L2: Extract audio + Voice Activity Detection ─────────────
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

  // ── L2: report detected speech ──────────────────────────────────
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

  // ── L3-L8: Transcribe client-side (bypasses Vercel 4.5MB limit) ──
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

  // ── Translate + comprehend (PARALLEL) ───────────────────────────
  // L14 (whole-video comprehension) runs alongside translation so it adds no
  // wall-clock time; its context then powers the semantic verify/repair pass.
  setStage("translating", 0, `Understanding video & translating to ${targetLanguage}...`);

  const sourceLangs = (transcribeResult.languageSpans || [])
    .map((s) => s.lang)
    .filter((l, i, a) => l && l !== "unknown" && a.indexOf(l) === i);

  const translateP = (async (): Promise<Caption[]> => {
    const translateRes = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ captions: rawCaptions, targetLanguage }),
      signal,
    });
    if (!translateRes.ok) {
      const err = await translateRes.json().catch(() => ({}));
      throw new Error(
        (err as { error?: string }).error || `Translation failed (${translateRes.status})`
      );
    }
    const translateData = await translateRes.json();
    return translateData.data.captions as Caption[];
  })();

  const comprehendP = comprehendVideo(rawCaptions, sourceLangs, signal);

  const [translatedCaptions, context] = await Promise.all([translateP, comprehendP]);

  setStage("translating", 100, "Translation complete");
  if (context?.domain) {
    console.log(`[Pipeline] Video understood as: ${context.domain}`);
  }

  // ── L15 + L16: semantic fidelity verify + context-aware repair ──
  // Runs in up to MAX_PASSES rounds ("second-pass sweep"): each round re-scans
  // every caption and repairs any remaining meaningless/mistranslated words.
  // Stops early as soon as a round makes zero corrections (converged), so the
  // extra pass only costs anything when there are actually stragglers left.
  const MAX_SEMANTIC_PASSES = 2;
  setStage("polishing", 0, "Verifying caption meaning...");
  let finalCaptions = translatedCaptions;
  const extraWarnings: string[] = [];
  try {
    let totalRepaired = 0;
    for (let pass = 0; pass < MAX_SEMANTIC_PASSES; pass++) {
      setStage(
        "polishing",
        pass === 0 ? 15 : 65,
        pass === 0
          ? "Verifying caption meaning..."
          : "Second-pass sweep for stragglers..."
      );
      const result = await verifyAndRepairCaptions(
        rawCaptions,
        finalCaptions,
        targetLanguage,
        context,
        signal
      );
      finalCaptions = result.captions;
      totalRepaired += result.repaired;
      console.log(
        `[Pipeline] Semantic pass ${pass + 1}: repaired ${result.repaired}`
      );
      // No stragglers left — converged, skip further sweeps.
      if (result.repaired === 0) break;
    }

    // Deterministic glossary fuzzy-match sweep: fixes close spelling garbles
    // of known terms (e.g. "bifasial" → "bifacial") the LLM pass may have left.
    const fuzzy = applyGlossaryFuzzyFix(finalCaptions, context, targetLanguage);
    finalCaptions = fuzzy.captions;
    totalRepaired += fuzzy.fixed;

    setStage(
      "polishing",
      100,
      totalRepaired > 0
        ? `Polished — corrected ${totalRepaired} caption(s)`
        : "Meaning verified"
    );
    if (totalRepaired > 0) {
      extraWarnings.push(`Semantic check corrected ${totalRepaired} caption(s).`);
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    console.warn("[Pipeline] Semantic verify skipped:", err);
    setStage("polishing", 100, "Translation complete");
  }

  return {
    captions: finalCaptions,
    detectedLanguage,
    duration,
    coverage: transcribeResult.coverage,
    languageSpans: transcribeResult.languageSpans,
    warnings: [...(transcribeResult.warnings || []), ...extraWarnings],
    context: context || undefined,
  };
}

// ═══════════════════════════════════════════════════════════════════════
// PIPELINE B: COMPRESS + UPLOAD TO SUPABASE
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

  onStatus("compressing", 0);

  // ── Compress video client-side ──────────────────────────────────
  let compressedBlob: Blob;
  try {
    compressedBlob = await compressVideo(videoFile, (p) => {
      onStatus("compressing", Math.round(p * 100));
    });
    console.log(
      `[Compress] ${(videoFile.size / (1024 * 1024)).toFixed(1)}MB → ${(compressedBlob.size / (1024 * 1024)).toFixed(1)}MB`
    );
  } catch (err) {
    console.warn("[Compress] Compression failed:", err);
    compressedBlob = videoFile;
  }

  // ── Check size limit (Supabase free plan = 50MB) ────────────────
  const SUPABASE_MAX_SIZE = 50 * 1024 * 1024; // 50MB
  const videoSizeMb = parseFloat((compressedBlob.size / (1024 * 1024)).toFixed(2));
  if (compressedBlob.size > SUPABASE_MAX_SIZE) {
    console.warn(
      `[Upload] Skipping — file is ${(compressedBlob.size / (1024 * 1024)).toFixed(0)}MB, exceeds 50MB Supabase limit`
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
    .upload(fileName, compressedBlob, {
      contentType: compressedBlob.type || "video/mp4",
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
// VIDEO COMPRESSION (Canvas + MediaRecorder)
// ═══════════════════════════════════════════════════════════════════════

async function compressVideo(
  file: File,
  onProgress: (p: number) => void
): Promise<Blob> {
  // Skip compression for very large files to avoid browser OOM
  if (file.size > 200 * 1024 * 1024) {
    console.log(
      `[Compress] Skipping — file is ${(file.size / (1024 * 1024)).toFixed(0)}MB, too large for browser compression`
    );
    return file;
  }

  // Check if MediaRecorder is available (not available in all environments)
  if (typeof MediaRecorder === "undefined") {
    console.warn("[Compress] MediaRecorder not available, skipping compression");
    return file;
  }

  return new Promise<Blob>((resolve, reject) => {
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    // crossOrigin not needed for blob URLs, but doesn't hurt
    video.crossOrigin = "anonymous";

    const blobUrl = URL.createObjectURL(file);
    let settled = false;

    // Timeout: if video doesn't fully load within 30s, skip compression
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      console.warn("[Compress] Timed out waiting for video to load, skipping");
      URL.revokeObjectURL(blobUrl);
      resolve(file);
    }, 30_000);

    const cleanup = () => {
      clearTimeout(timeout);
      URL.revokeObjectURL(blobUrl);
    };

    video.src = blobUrl;

    // Wait for the video to be fully playable before starting compression
    video.oncanplaythrough = () => {
      if (settled) return;

      const duration = video.duration;
      if (!duration || !isFinite(duration)) {
        if (settled) return;
        settled = true;
        cleanup();
        console.warn("[Compress] Cannot read video duration, skipping");
        resolve(file);
        return;
      }

      // Target: 720p, reduced bitrate
      const scale = Math.min(1, 720 / video.videoHeight);
      const w = Math.round(video.videoWidth * scale) || 640;
      const h = Math.round(video.videoHeight * scale) || 360;

      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        if (settled) return;
        settled = true;
        cleanup();
        console.warn("[Compress] Cannot get canvas context, skipping");
        resolve(file);
        return;
      }

      // Use MediaRecorder to capture compressed output
      const stream = canvas.captureStream(24); // 24 fps

      // Check for supported MIME types
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
          ? "video/webm;codecs=vp8"
          : "video/webm";

      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, {
          mimeType,
          videoBitsPerSecond: 1_500_000, // 1.5 Mbps — good quality at 720p
        });
      } catch {
        if (settled) return;
        settled = true;
        cleanup();
        console.warn("[Compress] MediaRecorder init failed, skipping");
        resolve(file);
        return;
      }

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        if (settled) return;
        settled = true;
        cleanup();
        const blob = new Blob(chunks, { type: mimeType });
        resolve(blob);
      };

      recorder.onerror = () => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(new Error("MediaRecorder error"));
      };

      recorder.start(1000); // chunk every 1 second

      // Play video at max speed and draw frames to canvas
      video.playbackRate = 16; // speed up to compress faster
      video.currentTime = 0;

      const drawFrame = () => {
        if (video.ended || video.paused) {
          try { recorder.stop(); } catch { /* already stopped */ }
          return;
        }

        ctx.drawImage(video, 0, 0, w, h);
        onProgress(Math.min(video.currentTime / duration, 1));
        requestAnimationFrame(drawFrame);
      };

      video.onplay = () => drawFrame();
      video.onended = () => {
        try { recorder.stop(); } catch { /* already stopped */ }
      };

      video.play().catch((err) => {
        // Autoplay blocked in production — skip compression gracefully
        if (settled) return;
        settled = true;
        cleanup();
        try { recorder.stop(); } catch { /* ignore */ }
        console.warn("[Compress] Autoplay blocked, skipping compression:", err);
        resolve(file); // Return original file instead of rejecting
      });
    };

    video.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      // In production, video load failures are common for certain formats
      // Return original file instead of rejecting — caption pipeline doesn't need compression
      console.warn("[Compress] Video element failed to load, skipping compression");
      resolve(file);
    };
  });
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
