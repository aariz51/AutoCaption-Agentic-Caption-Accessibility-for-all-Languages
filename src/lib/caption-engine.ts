/**
 * Caption Engine — Shared types, language definitions, SRT/VTT utilities
 *
 * UNIFIED PIPELINE (same as Flutter backend):
 *   Step 1: Whisper auto-detects language per segment → exact timestamps
 *   Step 2: AI translates all segments → target language, same timestamps
 */

// ─── Types ───────────────────────────────────────────────────────────

export interface Caption {
  index: number;
  start: number;
  end: number;
  text: string;
  /** Detected source language for this segment (Whisper code, e.g. "en", "ar"). */
  lang?: string;
}

/** A contiguous span of the timeline spoken in one language. */
export interface LanguageSpan {
  lang: string;
  start: number;
  end: number;
}

export interface SupportedLanguage {
  id: string;
  code: string;
  name: string;
  nativeName: string;
  script: "latin" | "arabic" | "devanagari" | "bengali" | "gurmukhi" | "tamil" | "telugu" | "kannada" | "malayalam" | "gujarati" | "cyrillic" | "cjk" | "thai" | "hebrew" | "greek" | "hangul";
  flag: string;
  region: "south_asian" | "middle_east" | "european" | "east_asian" | "southeast_asian" | "other";
  popular?: boolean;
}

export type ProcessingStage =
  | "idle"
  | "uploading"
  | "extracting"
  | "analyzing"
  | "transcribing"
  | "verifying"
  | "translating"
  | "polishing"
  | "done"
  | "error";

export interface ProcessingState {
  stage: ProcessingStage;
  progress: number; // 0-100
  message: string;
}

export interface TranscriptionResult {
  captions: Caption[];
  detectedLanguage: string;
  duration: number;
  /** Fraction (0-1) of detected speech that ended up covered by a caption. */
  coverage?: number;
  /** Contiguous language spans across the timeline (multilingual videos). */
  languageSpans?: LanguageSpan[];
  /** Non-fatal warnings surfaced from the pipeline (e.g. failed chunks). */
  warnings?: string[];
}

export interface CaptionStyle {
  fontFamily: string;
  fontSize: number;
  color: string;
  bgColor: string;
  position: "bottom" | "top" | "center";
  bold: boolean;
}

// ─── Supported Languages ────────────────────────────────────────────

export const SUPPORTED_LANGUAGES: SupportedLanguage[] = [
  // === POPULAR (shown first) ===
  { id: "english", code: "en-US", name: "English", nativeName: "English", script: "latin", flag: "🇺🇸", region: "european", popular: true },
  { id: "roman_urdu", code: "en-IN", name: "Roman Urdu", nativeName: "Roman Urdu", script: "latin", flag: "🇵🇰", region: "south_asian", popular: true },
  { id: "hindi", code: "hi-IN", name: "Hindi", nativeName: "हिंदी", script: "devanagari", flag: "🇮🇳", region: "south_asian", popular: true },
  { id: "arabic", code: "ar-SA", name: "Arabic", nativeName: "العربية", script: "arabic", flag: "🇸🇦", region: "middle_east", popular: true },
  { id: "spanish", code: "es-ES", name: "Spanish", nativeName: "Español", script: "latin", flag: "🇪🇸", region: "european", popular: true },
  { id: "french", code: "fr-FR", name: "French", nativeName: "Français", script: "latin", flag: "🇫🇷", region: "european", popular: true },

  // === SOUTH ASIAN ===
  { id: "urdu", code: "ur-PK", name: "Urdu", nativeName: "اردو", script: "arabic", flag: "🇵🇰", region: "south_asian" },
  { id: "bengali", code: "bn-IN", name: "Bengali", nativeName: "বাংলা", script: "bengali", flag: "🇧🇩", region: "south_asian" },
  { id: "punjabi", code: "pa-IN", name: "Punjabi", nativeName: "ਪੰਜਾਬੀ", script: "gurmukhi", flag: "🇮🇳", region: "south_asian" },
  { id: "tamil", code: "ta-IN", name: "Tamil", nativeName: "தமிழ்", script: "tamil", flag: "🇮🇳", region: "south_asian" },
  { id: "telugu", code: "te-IN", name: "Telugu", nativeName: "తెలుగు", script: "telugu", flag: "🇮🇳", region: "south_asian" },
  { id: "marathi", code: "mr-IN", name: "Marathi", nativeName: "मराठी", script: "devanagari", flag: "🇮🇳", region: "south_asian" },
  { id: "gujarati", code: "gu-IN", name: "Gujarati", nativeName: "ગુજરાતી", script: "gujarati", flag: "🇮🇳", region: "south_asian" },
  { id: "kannada", code: "kn-IN", name: "Kannada", nativeName: "ಕನ್ನಡ", script: "kannada", flag: "🇮🇳", region: "south_asian" },
  { id: "malayalam", code: "ml-IN", name: "Malayalam", nativeName: "മലയാളം", script: "malayalam", flag: "🇮🇳", region: "south_asian" },
  { id: "sinhala", code: "si-LK", name: "Sinhala", nativeName: "සිංහල", script: "latin", flag: "🇱🇰", region: "south_asian" },

  // === MIDDLE EAST ===
  { id: "persian", code: "fa-IR", name: "Persian", nativeName: "فارسی", script: "arabic", flag: "🇮🇷", region: "middle_east" },
  { id: "turkish", code: "tr-TR", name: "Turkish", nativeName: "Türkçe", script: "latin", flag: "🇹🇷", region: "middle_east" },
  { id: "hebrew", code: "he-IL", name: "Hebrew", nativeName: "עברית", script: "hebrew", flag: "🇮🇱", region: "middle_east" },

  // === EUROPEAN ===
  { id: "english_uk", code: "en-GB", name: "English (UK)", nativeName: "English", script: "latin", flag: "🇬🇧", region: "european" },
  { id: "german", code: "de-DE", name: "German", nativeName: "Deutsch", script: "latin", flag: "🇩🇪", region: "european" },
  { id: "portuguese", code: "pt-BR", name: "Portuguese", nativeName: "Português", script: "latin", flag: "🇧🇷", region: "european" },
  { id: "italian", code: "it-IT", name: "Italian", nativeName: "Italiano", script: "latin", flag: "🇮🇹", region: "european" },
  { id: "dutch", code: "nl-NL", name: "Dutch", nativeName: "Nederlands", script: "latin", flag: "🇳🇱", region: "european" },
  { id: "polish", code: "pl-PL", name: "Polish", nativeName: "Polski", script: "latin", flag: "🇵🇱", region: "european" },
  { id: "swedish", code: "sv-SE", name: "Swedish", nativeName: "Svenska", script: "latin", flag: "🇸🇪", region: "european" },
  { id: "norwegian", code: "no-NO", name: "Norwegian", nativeName: "Norsk", script: "latin", flag: "🇳🇴", region: "european" },
  { id: "danish", code: "da-DK", name: "Danish", nativeName: "Dansk", script: "latin", flag: "🇩🇰", region: "european" },
  { id: "finnish", code: "fi-FI", name: "Finnish", nativeName: "Suomi", script: "latin", flag: "🇫🇮", region: "european" },
  { id: "greek", code: "el-GR", name: "Greek", nativeName: "Ελληνικά", script: "greek", flag: "🇬🇷", region: "european" },
  { id: "romanian", code: "ro-RO", name: "Romanian", nativeName: "Română", script: "latin", flag: "🇷🇴", region: "european" },
  { id: "czech", code: "cs-CZ", name: "Czech", nativeName: "Čeština", script: "latin", flag: "🇨🇿", region: "european" },
  { id: "hungarian", code: "hu-HU", name: "Hungarian", nativeName: "Magyar", script: "latin", flag: "🇭🇺", region: "european" },
  { id: "russian", code: "ru-RU", name: "Russian", nativeName: "Русский", script: "cyrillic", flag: "🇷🇺", region: "european" },
  { id: "ukrainian", code: "uk-UA", name: "Ukrainian", nativeName: "Українська", script: "cyrillic", flag: "🇺🇦", region: "european" },

  // === EAST ASIAN ===
  { id: "japanese", code: "ja-JP", name: "Japanese", nativeName: "日本語", script: "cjk", flag: "🇯🇵", region: "east_asian" },
  { id: "korean", code: "ko-KR", name: "Korean", nativeName: "한국어", script: "hangul", flag: "🇰🇷", region: "east_asian" },
  { id: "chinese", code: "zh-CN", name: "Chinese (Simplified)", nativeName: "简体中文", script: "cjk", flag: "🇨🇳", region: "east_asian" },
  { id: "chinese_traditional", code: "zh-TW", name: "Chinese (Traditional)", nativeName: "繁體中文", script: "cjk", flag: "🇹🇼", region: "east_asian" },

  // === SOUTHEAST ASIAN ===
  { id: "indonesian", code: "id-ID", name: "Indonesian", nativeName: "Bahasa Indonesia", script: "latin", flag: "🇮🇩", region: "southeast_asian" },
  { id: "thai", code: "th-TH", name: "Thai", nativeName: "ภาษาไทย", script: "thai", flag: "🇹🇭", region: "southeast_asian" },
  { id: "vietnamese", code: "vi-VN", name: "Vietnamese", nativeName: "Tiếng Việt", script: "latin", flag: "🇻🇳", region: "southeast_asian" },
  { id: "malay", code: "ms-MY", name: "Malay", nativeName: "Bahasa Melayu", script: "latin", flag: "🇲🇾", region: "southeast_asian" },
  { id: "filipino", code: "fil-PH", name: "Filipino", nativeName: "Filipino", script: "latin", flag: "🇵🇭", region: "southeast_asian" },

  // === OTHER ===
  { id: "swahili", code: "sw-KE", name: "Swahili", nativeName: "Kiswahili", script: "latin", flag: "🇰🇪", region: "other" },
];

// ─── Region Labels ──────────────────────────────────────────────────

export const REGION_LABELS: Record<string, string> = {
  south_asian: "South Asian",
  middle_east: "Middle East",
  european: "European",
  east_asian: "East Asian",
  southeast_asian: "Southeast Asian",
  other: "Other",
};

// ─── SRT / VTT Utilities ────────────────────────────────────────────

const pad = (num: number, size = 2): string =>
  String(num).padStart(size, "0");

const formatTimeSRT = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)},${pad(ms, 3)}`;
};

const formatTimeVTT = (seconds: number): string => {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);
  return `${pad(h)}:${pad(m)}:${pad(s)}.${pad(ms, 3)}`;
};

export const formatTimestamp = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${pad(m)}:${pad(s)}`;
};

export const generateSRT = (captions: Caption[]): string => {
  return captions
    .map((cap, i) => {
      const start = formatTimeSRT(cap.start);
      const end = formatTimeSRT(cap.end);
      return `${i + 1}\n${start} --> ${end}\n${cap.text}\n`;
    })
    .join("\n");
};

export const generateVTT = (captions: Caption[]): string => {
  const lines = ["WEBVTT\n"];
  captions.forEach((cap) => {
    const start = formatTimeVTT(cap.start);
    const end = formatTimeVTT(cap.end);
    lines.push(`${start} --> ${end}`);
    lines.push(cap.text);
    lines.push("");
  });
  return lines.join("\n");
};

export const parseSRT = (srtContent: string): Caption[] => {
  const captions: Caption[] = [];
  const blocks = srtContent.trim().split(/\n\n+/);

  blocks.forEach((block) => {
    const lines = block.split("\n");
    if (lines.length >= 3) {
      const timeLine = lines[1];
      const timeMatch = timeLine.match(
        /(\d{2}:\d{2}:\d{2},\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2},\d{3})/
      );

      if (timeMatch) {
        const text = lines.slice(2).join("\n");
        const parseSRTTime = (ts: string): number => {
          const [hms, ms] = ts.split(",");
          const [h, m, s] = hms.split(":").map(Number);
          return h * 3600 + m * 60 + s + parseInt(ms) / 1000;
        };
        captions.push({
          index: parseInt(lines[0]) || captions.length + 1,
          start: parseSRTTime(timeMatch[1]),
          end: parseSRTTime(timeMatch[2]),
          text,
        });
      }
    }
  });

  return captions;
};

export const parseVTT = (vttContent: string): Caption[] => {
  const captions: Caption[] = [];
  const content = vttContent.replace(/^WEBVTT[\s\S]*?\n\n/, "");
  const blocks = content.trim().split(/\n\n+/);

  blocks.forEach((block) => {
    const lines = block.split("\n");
    if (lines.length >= 2) {
      const timeLine = lines[0];
      const timeMatch = timeLine.match(
        /(\d{2}:\d{2}:\d{2}\.\d{3})\s*-->\s*(\d{2}:\d{2}:\d{2}\.\d{3})/
      );

      if (timeMatch) {
        const text = lines.slice(1).join("\n");
        const parseVTTTime = (ts: string): number => {
          const [hms, ms] = ts.split(".");
          const [h, m, s] = hms.split(":").map(Number);
          return h * 3600 + m * 60 + s + parseInt(ms) / 1000;
        };
        captions.push({
          index: captions.length + 1,
          start: parseVTTTime(timeMatch[1]),
          end: parseVTTTime(timeMatch[2]),
          text,
        });
      }
    }
  });

  return captions;
};

// ─── Helpers ────────────────────────────────────────────────────────

export const getLanguageById = (id: string): SupportedLanguage | undefined =>
  SUPPORTED_LANGUAGES.find((lang) => lang.id === id);

export const getPopularLanguages = (): SupportedLanguage[] =>
  SUPPORTED_LANGUAGES.filter((lang) => lang.popular);

export const getLanguagesByRegion = (): Record<string, SupportedLanguage[]> => {
  const grouped: Record<string, SupportedLanguage[]> = {};
  for (const lang of SUPPORTED_LANGUAGES) {
    if (!grouped[lang.region]) grouped[lang.region] = [];
    grouped[lang.region].push(lang);
  }
  return grouped;
};

/**
 * Accepted video MIME types
 */
export const ACCEPTED_VIDEO_TYPES: Record<string, string[]> = {
  "video/mp4": [".mp4"],
  "video/quicktime": [".mov"],
  "video/webm": [".webm"],
  "video/x-msvideo": [".avi"],
  "video/x-matroska": [".mkv"],
  "video/mpeg": [".mpeg", ".mpg"],
};

export const MAX_FILE_SIZE_MB = 1024;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;
