import type { Caption } from "./caption-engine";
import {
  getActiveCaptionWordIndex,
  getCaptionWords,
  isWordAnimation,
  type CaptionStyleConfig,
} from "./caption-styles";
import { enforceRealtimePlayback } from "./media-sync";

export interface ExportOptions {
  videoUrl: string;
  captions: Caption[];
  style?: CaptionStyleConfig;
  onProgress?: (percent: number) => void;
}

/**
 * Export video with burned-in captions using Canvas + MediaRecorder.
 * Works entirely in the browser — no server needed.
 */
export async function exportVideoWithCaptions(
  options: ExportOptions
): Promise<Blob> {
  const { videoUrl, captions, style, onProgress } = options;

  return new Promise<Blob>((resolve, reject) => {
    // Create an offscreen video element for reading frames
    const video = document.createElement("video");

    // Only set crossOrigin for non-blob URLs (blob URLs don't support CORS)
    const isBlobUrl = videoUrl.startsWith("blob:");
    if (!isBlobUrl) {
      video.crossOrigin = "anonymous";
    }

    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";

    // Timeout for loading
    const loadTimeout = setTimeout(() => {
      reject(new Error("Video loading timed out after 30 seconds"));
    }, 30000);

    video.onerror = (e) => {
      clearTimeout(loadTimeout);
      console.error("[Export] Video load error:", e);
      reject(new Error("Failed to load video for export"));
    };

    // Wait for the video to be ready to play
    const onReady = () => {
      clearTimeout(loadTimeout);
      enforceRealtimePlayback(video);

      const width = video.videoWidth || 1280;
      const height = video.videoHeight || 720;

      console.log(`[Export] Video loaded: ${width}x${height}, duration: ${video.duration}s`);

      // Create canvas for compositing
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d")!;

      // Set up MediaRecorder to capture the canvas stream
      const stream = canvas.captureStream(30); // 30 fps

      // Try to get audio from the video
      try {
        const audioCtx = new AudioContext();
        const source = audioCtx.createMediaElementSource(video);
        const dest = audioCtx.createMediaStreamDestination();
        source.connect(dest);
        source.connect(audioCtx.destination);
        // Add audio track to stream
        dest.stream.getAudioTracks().forEach((track) => {
          stream.addTrack(track);
        });
      } catch {
        console.warn("[Export] Could not capture audio, exporting video only");
      }

      // Choose codec
      const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
        ? "video/webm;codecs=vp9"
        : MediaRecorder.isTypeSupported("video/webm;codecs=vp8")
        ? "video/webm;codecs=vp8"
        : "video/webm";

      const recorder = new MediaRecorder(stream, {
        mimeType,
        videoBitsPerSecond: 5_000_000, // 5 Mbps
      });

      const chunks: Blob[] = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunks.push(e.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        console.log(`[Export] ✓ Complete: ${(blob.size / 1024 / 1024).toFixed(1)} MB`);
        resolve(blob);
      };

      recorder.onerror = () => reject(new Error("MediaRecorder error"));

      // Draw each frame
      const drawFrame = () => {
        if (video.ended || video.paused) {
          recorder.stop();
          return;
        }

        // Draw video frame
        ctx.drawImage(video, 0, 0, width, height);

        // Find active caption
        const currentTime = video.currentTime;
        const caption = captions.find(
          (c) => currentTime >= c.start && currentTime <= c.end
        );

        if (caption) {
          drawCaption(ctx, caption, width, height, style, currentTime);
        }

        // Report progress
        if (onProgress && video.duration) {
          onProgress(Math.min(99, (currentTime / video.duration) * 100));
        }

        requestAnimationFrame(drawFrame);
      };

      // Unmute for audio capture and start
      video.muted = false;
      video.currentTime = 0;
      enforceRealtimePlayback(video);

      // Start recording and playing
      recorder.start(100); // chunk every 100ms
      video
        .play()
        .then(() => {
          drawFrame();
        })
        .catch((playErr) => {
          console.error("[Export] Play failed:", playErr);
          // Retry muted if unmuted play fails
          video.muted = true;
          video
            .play()
            .then(() => drawFrame())
            .catch(reject);
        });

      // Handle video end
      video.onended = () => {
        setTimeout(() => {
          recorder.stop();
          onProgress?.(100);
        }, 500);
      };
    };

    // Use canplaythrough for reliable loading
    video.addEventListener("canplaythrough", onReady, { once: true });

    // Set source AFTER adding event listeners
    video.src = videoUrl;
    video.load();
  });
}

/**
 * Draw caption text on canvas with styling.
 */
function drawCaption(
  ctx: CanvasRenderingContext2D,
  caption: Caption,
  canvasWidth: number,
  canvasHeight: number,
  style: CaptionStyleConfig | undefined,
  currentTime: number
) {
  const fontSize = style?.fontSize
    ? Math.round((style.fontSize / 480) * canvasHeight)
    : Math.round(canvasHeight * 0.05);
  const fontFamily = style?.fontFamily || "Inter, sans-serif";
  const fontWeight = style?.fontWeight || 700;
  const textColor = style?.textColor || "#FFFFFF";
  const bgColor = style?.backgroundColor || "rgba(0,0,0,0.75)";
  const highlightColor = style?.highlightColor || "transparent";
  const borderRadius = style?.borderRadius || 6;
  const paddingX = style?.paddingX || 10;
  const paddingY = style?.paddingY || 6;
  const strokeWidth = style?.strokeWidth || 0;
  const strokeColor = style?.strokeColor || "#000000";

  // Compute position
  const posX = style?.positionX
    ? (style.positionX / 100) * canvasWidth
    : canvasWidth / 2;
  const posY = style?.positionY
    ? (style.positionY / 100) * canvasHeight
    : canvasHeight * 0.85;

  // Apply text transform
  let displayText = caption.text;
  if (style?.textTransform === "uppercase") displayText = caption.text.toUpperCase();
  else if (style?.textTransform === "lowercase")
    displayText = caption.text.toLowerCase();
  else if (style?.textTransform === "capitalize")
    displayText = caption.text.replace(/\b\w/g, (m) => m.toUpperCase());

  ctx.save();

  // Font
  ctx.font = `${fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const words = getCaptionWords(displayText);
  const wordMode = !!style && isWordAnimation(style.animation) && words.length > 1;
  const activeWordIndex = wordMode
    ? getActiveCaptionWordIndex(caption.text, caption.start, caption.end, currentTime)
    : -1;
  const activeColor =
    highlightColor !== "transparent" ? highlightColor : "#FFD400";
  const activeScale =
    style?.animation === "word-pop" || style?.animation === "word-bounce"
      ? 1.18
      : style?.animation === "karaoke" || style?.animation === "color-swap"
        ? 1.08
        : 1;

  // Measure text
  const spaceWidth = ctx.measureText(" ").width;
  const wordWidths = words.map((word, i) =>
    ctx.measureText(word).width * (i === activeWordIndex ? activeScale : 1)
  );
  const metrics = ctx.measureText(displayText);
  const textWidth = wordMode
    ? wordWidths.reduce((sum, w) => sum + w, 0) + spaceWidth * (words.length - 1)
    : metrics.width;
  const textHeight = fontSize * 1.2;

  // Scale padding
  const padX = Math.round((paddingX / 480) * canvasHeight);
  const padY = Math.round((paddingY / 480) * canvasHeight);

  // Background rectangle
  const bgWidth = textWidth + padX * 2;
  const bgHeight = textHeight + padY * 2;
  const bgX = posX - bgWidth / 2;
  const bgY = posY - bgHeight / 2;

  // Draw background
  const effectiveBg =
    wordMode ? bgColor : highlightColor !== "transparent" ? highlightColor : bgColor;
  if (effectiveBg && effectiveBg !== "transparent") {
    ctx.fillStyle = effectiveBg;
    const r = Math.round((borderRadius / 480) * canvasHeight);
    roundRect(ctx, bgX, bgY, bgWidth, bgHeight, r);
    ctx.fill();
  }

  ctx.lineWidth = Math.round((strokeWidth / 480) * canvasHeight);
  ctx.lineJoin = "round";

  if (wordMode) {
    let x = posX - textWidth / 2;
    words.forEach((word, i) => {
      const isActive = i === activeWordIndex;
      const scale = isActive ? activeScale : 1;
      const naturalWidth = ctx.measureText(word).width;
      const scaledWidth = naturalWidth * scale;
      const centerX = x + scaledWidth / 2;

      if (
        isActive &&
        (style?.animation === "word-pop" ||
          style?.animation === "word-bounce" ||
          style?.animation === "karaoke")
      ) {
        ctx.fillStyle = activeColor;
        const wordPadX = padX * 0.55;
        const wordPadY = padY * 0.45;
        roundRect(
          ctx,
          centerX - scaledWidth / 2 - wordPadX,
          posY - textHeight / 2 - wordPadY,
          scaledWidth + wordPadX * 2,
          textHeight + wordPadY * 2,
          Math.round((borderRadius / 480) * canvasHeight)
        );
        ctx.fill();
      }

      ctx.save();
      ctx.translate(centerX, posY);
      ctx.scale(scale, scale);
      ctx.strokeStyle = strokeColor;
      ctx.fillStyle = isActive
        ? style?.animation === "word-pop" || style?.animation === "word-bounce"
          ? "#0B0B0F"
          : activeColor
        : textColor;
      if (strokeWidth > 0) ctx.strokeText(word, 0, 0);
      ctx.fillText(word, 0, 0);
      ctx.restore();

      x += scaledWidth + spaceWidth;
    });
  } else {
    // Draw stroke
    if (strokeWidth > 0) {
      ctx.strokeStyle = strokeColor;
      ctx.strokeText(displayText, posX, posY);
    }

    // Draw text
    ctx.fillStyle = textColor;
    ctx.fillText(displayText, posX, posY);
  }

  ctx.restore();
}

/**
 * Draw a rounded rectangle on a canvas context.
 */
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
