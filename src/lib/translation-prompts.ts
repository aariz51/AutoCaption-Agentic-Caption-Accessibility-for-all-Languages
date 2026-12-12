/**
 * Translation Prompt Builder
 * Generates language-specific prompts for AI translation
 * Same prompt templates as the Flutter backend's translation.js
 */

// Language config for prompt building
const LANGUAGE_CONFIG: Record<string, { name: string; script: string; nativeName: string }> = {
  roman_urdu: { name: "Roman Urdu", script: "latin", nativeName: "Roman Urdu (Latin script)" },
  urdu: { name: "Urdu", script: "arabic", nativeName: "اردو" },
  hindi: { name: "Hindi", script: "devanagari", nativeName: "हिंदी" },
  english: { name: "English", script: "latin", nativeName: "English" },
  english_uk: { name: "English (UK)", script: "latin", nativeName: "English" },
  arabic: { name: "Arabic", script: "arabic", nativeName: "العربية" },
  persian: { name: "Persian", script: "arabic", nativeName: "فارسی" },
  spanish: { name: "Spanish", script: "latin", nativeName: "Español" },
  french: { name: "French", script: "latin", nativeName: "Français" },
  german: { name: "German", script: "latin", nativeName: "Deutsch" },
  portuguese: { name: "Portuguese", script: "latin", nativeName: "Português" },
  italian: { name: "Italian", script: "latin", nativeName: "Italiano" },
  dutch: { name: "Dutch", script: "latin", nativeName: "Nederlands" },
  indonesian: { name: "Indonesian", script: "latin", nativeName: "Bahasa Indonesia" },
  turkish: { name: "Turkish", script: "latin", nativeName: "Türkçe" },
  bengali: { name: "Bengali", script: "bengali", nativeName: "বাংলা" },
  punjabi: { name: "Punjabi", script: "gurmukhi", nativeName: "ਪੰਜਾਬੀ" },
  tamil: { name: "Tamil", script: "tamil", nativeName: "தமிழ்" },
  telugu: { name: "Telugu", script: "telugu", nativeName: "తెలుగు" },
  marathi: { name: "Marathi", script: "devanagari", nativeName: "मराठी" },
  gujarati: { name: "Gujarati", script: "gujarati", nativeName: "ગુજરાતી" },
  kannada: { name: "Kannada", script: "kannada", nativeName: "ಕನ್ನಡ" },
  malayalam: { name: "Malayalam", script: "malayalam", nativeName: "മലയാളം" },
  japanese: { name: "Japanese", script: "cjk", nativeName: "日本語" },
  korean: { name: "Korean", script: "hangul", nativeName: "한국어" },
  chinese: { name: "Chinese (Simplified)", script: "cjk", nativeName: "简体中文" },
  chinese_traditional: { name: "Chinese (Traditional)", script: "cjk", nativeName: "繁體中文" },
  russian: { name: "Russian", script: "cyrillic", nativeName: "Русский" },
  ukrainian: { name: "Ukrainian", script: "cyrillic", nativeName: "Українська" },
  thai: { name: "Thai", script: "thai", nativeName: "ภาษาไทย" },
  vietnamese: { name: "Vietnamese", script: "latin", nativeName: "Tiếng Việt" },
  swedish: { name: "Swedish", script: "latin", nativeName: "Svenska" },
  norwegian: { name: "Norwegian", script: "latin", nativeName: "Norsk" },
  danish: { name: "Danish", script: "latin", nativeName: "Dansk" },
  finnish: { name: "Finnish", script: "latin", nativeName: "Suomi" },
  polish: { name: "Polish", script: "latin", nativeName: "Polski" },
  greek: { name: "Greek", script: "greek", nativeName: "Ελληνικά" },
  romanian: { name: "Romanian", script: "latin", nativeName: "Română" },
  czech: { name: "Czech", script: "latin", nativeName: "Čeština" },
  hungarian: { name: "Hungarian", script: "latin", nativeName: "Magyar" },
  hebrew: { name: "Hebrew", script: "hebrew", nativeName: "עברית" },
  malay: { name: "Malay", script: "latin", nativeName: "Bahasa Melayu" },
  filipino: { name: "Filipino", script: "latin", nativeName: "Filipino" },
  swahili: { name: "Swahili", script: "latin", nativeName: "Kiswahili" },
  sinhala: { name: "Sinhala", script: "latin", nativeName: "සිංහල" },
};

export function getLanguageConfig(lang: string) {
  return LANGUAGE_CONFIG[lang] || { name: lang, script: "latin", nativeName: lang };
}

/**
 * Build translation prompt for the Roman Urdu target
 */
function buildRomanUrduPrompt(inputText: string): string {
  return `You are a STRICT word-for-word translator and transliterator. Your job is to convert ALL text into ROMAN URDU (Urdu language written using Latin/English alphabet).

The input comes from a video where the speaker talks in MULTIPLE LANGUAGES (Arabic, Hindi, Urdu, English, etc.) throughout. You MUST handle ALL of them correctly.

ABSOLUTE RULES — VIOLATION IS UNACCEPTABLE:

1. ENGLISH → Translate to ROMAN URDU meaning
   - "What happened" → "KYA HUA"
   - "Today we will talk about" → "AAJ HUM BAAT KARENGE"
   - "This is very important" → "YEH BOHAT ZAROORI HAI"
   - "Subscribe to my channel" → "MERE CHANNEL KO SUBSCRIBE KARO"
   - "I will tell you" → "MEIN AAP KO BATAUNGA"

2. ARABIC / QURANIC TEXT → Phonetic Roman TRANSLITERATION (NOT translation of meaning)
   This is CRITICAL — Arabic text must be TRANSLITERATED letter-by-letter into Roman script:
   - "بسم الله الرحمن الرحيم" → "BISMILLAHIR RAHMANIR RAHEEM"
   - "سورة الفاتحة" → "SURAH AL-FATIHA"
   - "الحمد لله رب العالمين" → "ALHAMDULILLAHI RABBIL AALAMEEN"
   - "الرحمن الرحيم" → "AR-RAHMANIR RAHEEM"
   - "مالك يوم الدين" → "MAALIKI YAWMID DEEN"
   - "إياك نعبد وإياك نستعين" → "IYYAKA NA'BUDU WA IYYAKA NASTA'EEN"
   - "Surah Al-Fatihah" → "SURAH AL-FATIHA" (already transliterated, keep as-is)
   - "SURAH AL-FATIHAH ALLAH" → "SURAH AL-FATIHA ALLAH"
   - "Bismillah" → "BISMILLAH"
   - "Alhamdulillah" → "ALHAMDULILLAH"
   - "SubhanAllah" → "SUBHANALLAH"
   - "Insha Allah" → "INSHA ALLAH"
   - "Assalamu Alaikum" → "ASSALAMU ALAIKUM"
   If Arabic words are ALREADY in Roman/Latin script (like "Surah Al-Fatihah"), keep them as-is in UPPERCASE.

3. HINDI → Translate to ROMAN URDU meaning
   - "यह बहुत ज़रूरी है" → "YEH BOHAT ZAROORI HAI"
   - "आज हम बात करेंगे" → "AAJ HUM BAAT KARENGE"

4. URDU SCRIPT → Roman Urdu transliteration
   - "آپ کیسے ہیں" → "AAP KAISE HAIN"
   - "میں آپ کو بتاؤں گا" → "MEIN AAP KO BATAUNGA"

5. EXCEPTION: Tech/brand words stay as-is
   - phone, video, subscribe, app, YouTube, Instagram, WhatsApp, etc.

6. DO NOT ADD ANY EXTRA WORDS — only translate/transliterate what is given

7. OUTPUT FORMAT:
   - UPPERCASE Latin letters only (A-Z, spaces, basic punctuation)
   - Input is a JSON array containing stable caption IDs and text
   - Return ONLY a valid JSON array of objects shaped {"id": NUMBER, "text": "TRANSLATION"}
   - Return every input ID exactly once; never invent, omit, or reorder IDs
   - Do not return timestamps, markdown, explanations, notes, or comments

Convert ALL of the following to Roman Urdu:

${inputText}`;
}

/**
 * Build translation prompt for any target language
 */
export function buildTranslationPrompt(inputText: string, targetLanguage: string): string {
  // Special case: Roman Urdu
  if (targetLanguage === "roman_urdu") {
    return buildRomanUrduPrompt(inputText);
  }

  const langConfig = getLanguageConfig(targetLanguage);

  // English
  if (targetLanguage === "english" || targetLanguage === "english_uk") {
    return `You are a STRICT word-for-word translator. Your job is to translate ALL text into ENGLISH.

ABSOLUTE RULES — VIOLATION IS UNACCEPTABLE:

1. TRANSLATE EVERY WORD TO ENGLISH
   - If Urdu/Hindi: "Aaj hum baat karenge" → "Today we will talk"
   - If Arabic: "بسم الله الرحمن الرحيم" → "In the name of God, the Most Gracious, the Most Merciful"
   - If already English: keep as-is
   - If mixed: translate non-English parts, keep English parts

2. DO NOT ADD ANY EXTRA WORDS — only translate what is given

3. OUTPUT FORMAT:
   - Input is a JSON array containing stable caption IDs and text
   - Return ONLY a valid JSON array of objects shaped {"id": NUMBER, "text": "TRANSLATION"}
   - Return every input ID exactly once; never invent, omit, or reorder IDs
   - Do not return timestamps, markdown, explanations, notes, or comments

Translate ALL of the following to English:

${inputText}`;
  }

  // All other languages
  return `You are a STRICT word-for-word translator. Your job is to translate ALL text into ${langConfig.name} (${langConfig.nativeName}).

ABSOLUTE RULES — VIOLATION IS UNACCEPTABLE:

1. TRANSLATE EVERY WORD TO ${langConfig.name.toUpperCase()}
   - If the text is in English → translate to ${langConfig.name}
   - If the text is in Arabic/Urdu/Hindi → translate to ${langConfig.name}
   - If the text is already in ${langConfig.name} → keep as-is
   - If mixed languages → translate ALL parts to ${langConfig.name}

2. OUTPUT MUST BE IN ${langConfig.name.toUpperCase()} SCRIPT
   - Use the native script of ${langConfig.name} (${langConfig.nativeName})
   ${langConfig.script === "latin" ? "- Output in Latin alphabet" : `- DO NOT transliterate to Latin/English — use ${langConfig.name} script`}

3. EXCEPTION: Technical/brand words used naturally can stay as-is
   - phone, video, subscribe, app, YouTube, Instagram, Facebook, Google, WhatsApp, etc.

4. DO NOT ADD ANY EXTRA WORDS — only translate what is given

5. OUTPUT FORMAT:
   - Input is a JSON array containing stable caption IDs and text
   - Return ONLY a valid JSON array of objects shaped {"id": NUMBER, "text": "TRANSLATION"}
   - Return every input ID exactly once; never invent, omit, or reorder IDs
   - Do not return timestamps, markdown, explanations, notes, or comments

Translate ALL of the following to ${langConfig.name}:

${inputText}`;
}

export function buildTranslationInput(
  captions: { index: number; text: string; start?: number; end?: number }[]
): string {
  return JSON.stringify(
    captions.map((caption) => ({ id: caption.index, text: caption.text }))
  );
}

/**
 * Check if text contains non-Latin characters
 */
export function containsNonLatin(text: string): boolean {
  return /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0900-\u097F\u0980-\u09FF\u0A00-\u0A7F\u0B00-\u0B7F\u0B80-\u0BFF\u0C00-\u0C7F\u0C80-\u0CFF\u0D00-\u0D7F]/.test(text);
}

/**
 * Force text to Roman script — safety net for Roman Urdu
 */
export function forceRomanScript(text: string): string {
  if (!containsNonLatin(text)) {
    return text.toUpperCase();
  }

  // Remove non-Latin characters as last resort
  let result = text.replace(
    /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u0900-\u097F]/g,
    ""
  );
  result = result.replace(/\s+/g, " ").trim();
  const upper = result.toUpperCase();
  return /[A-Z]/.test(upper) && upper.trim().length > 0 ? upper : "[...]";
}

/**
 * Parse AI translation response into caption objects
 */
export function parseTranslationResponse(
  originalCaptions: { index: number; start: number; end: number; text: string }[],
  responseText: string,
  targetLanguage: string
): { index: number; start: number; end: number; text: string }[] {
  const structured = parseStructuredTranslations(responseText);
  if (structured) {
    const byId = new Map<number, string | null>();
    for (const item of structured) {
      byId.set(item.id, byId.has(item.id) ? null : item.text);
    }
    return originalCaptions.map((original) => ({
      ...original,
      text: normalizeTargetText(
        byId.get(original.index) || original.text,
        targetLanguage,
        original.text
      ),
    }));
  }

  const lines = responseText
    .trim()
    .split("\n")
    .filter((line) => line.trim());

  return originalCaptions.map((original, idx) => {
    // Try to match by line number
    for (const line of lines) {
      const match = line.match(
        new RegExp(`^${idx + 1}\\.\\s*(?:\\[.*?\\]\\s*)?(.+)$`, "i")
      );
      if (match) {
        let text = match[1].trim();
        text = text.replace(/\[\d+\.\d+s\s*-\s*\d+\.\d+s\]/g, "").trim();

        text = normalizeTargetText(text, targetLanguage, original.text);

        return {
          index: original.index || idx + 1,
          start: original.start,
          end: original.end,
          text,
        };
      }
    }

    // Fallback: use position
    if (lines[idx]) {
      let text = lines[idx].replace(/^\d+\.?\s*(?:\[.*?\]\s*)?/, "").trim();
      text = normalizeTargetText(text, targetLanguage, original.text);
      return {
        index: original.index || idx + 1,
        start: original.start,
        end: original.end,
        text:
          text ||
          normalizeTargetText(original.text, targetLanguage, original.text),
      };
    }

    // Last resort: keep original
    return {
      index: original.index || idx + 1,
      start: original.start,
      end: original.end,
      text: normalizeTargetText(original.text, targetLanguage, original.text),
    };
  });
}

export function parseTranslationResponseResult(
  originalCaptions: { index: number; start: number; end: number; text: string }[],
  responseText: string,
  targetLanguage: string
): {
  captions: { index: number; start: number; end: number; text: string }[];
  complete: boolean;
  invalidIds: number[];
} {
  const items = parseStructuredTranslations(responseText);
  if (!items) {
    return {
      captions: parseTranslationResponse(
        originalCaptions,
        responseText,
        targetLanguage
      ),
      complete: false,
      invalidIds: originalCaptions.map((caption) => caption.index),
    };
  }

  const expectedIds = new Set(originalCaptions.map((caption) => caption.index));
  const counts = new Map<number, number>();
  const translatedById = new Map<number, string>();
  let hasUnknownId = false;

  for (const item of items) {
    if (!expectedIds.has(item.id)) {
      hasUnknownId = true;
      continue;
    }
    counts.set(item.id, (counts.get(item.id) || 0) + 1);
    translatedById.set(item.id, item.text);
  }

  const invalidIds = originalCaptions
    .filter((caption) => {
      const text = translatedById.get(caption.index) || "";
      return (
        counts.get(caption.index) !== 1 ||
        !text.trim() ||
        hasImplausibleLengthChange(caption.text, text) ||
        (targetLanguage === "roman_urdu" &&
          (containsNonLatin(text) || looksLikeEnglishInsteadOfRomanUrdu(text)))
      );
    })
    .map((caption) => caption.index);

  return {
    captions: parseTranslationResponse(
      originalCaptions,
      responseText,
      targetLanguage
    ),
    complete:
      !hasUnknownId &&
      invalidIds.length === 0 &&
      items.length === originalCaptions.length,
    invalidIds,
  };
}

function hasImplausibleLengthChange(source: string, target: string): boolean {
  const sourceCount = countWords(source);
  const targetCount = countWords(target);
  if (sourceCount === 0 || targetCount === 0) return true;

  const maximum =
    sourceCount <= 2 ? sourceCount + 2 : Math.ceil(sourceCount * 1.8);
  if (targetCount > maximum) return true;

  const minimum = sourceCount >= 5 ? Math.floor(sourceCount * 0.4) : 1;
  return targetCount < minimum;
}

function countWords(text: string): number {
  return text.trim().split(/\s+/u).filter(Boolean).length;
}

function looksLikeEnglishInsteadOfRomanUrdu(text: string): boolean {
  const tokens = text.toUpperCase().match(/[A-Z]+/g) || [];
  if (tokens.length === 0) return false;

  const englishWords = new Set([
    "AGAIN",
    "AND",
    "AT",
    "BEEN",
    "DIFFERENCE",
    "FOR",
    "HAS",
    "HAVE",
    "IMPORTANT",
    "IT",
    "LOOK",
    "OF",
    "ON",
    "RUNNING",
    "THAT",
    "THE",
    "THESE",
    "THING",
    "THIS",
    "TO",
    "VERY",
    "WEIGHS",
    "WILL",
    "YOU",
  ]);
  const romanUrduWords = new Set([
    "AAJ",
    "AAP",
    "ACHA",
    "AGAR",
    "ANDAR",
    "APNE",
    "APNI",
    "AUR",
    "BOHAT",
    "DEKHO",
    "EK",
    "FARQ",
    "GAYA",
    "GAYI",
    "HAI",
    "HAIN",
    "HUM",
    "IN",
    "ISKE",
    "ISKO",
    "JAB",
    "JO",
    "KA",
    "KARNA",
    "KARNI",
    "KE",
    "KI",
    "KO",
    "LAGANA",
    "LAGAYA",
    "MEIN",
    "NAHI",
    "PAR",
    "RAAT",
    "SAATH",
    "TOU",
    "UPAR",
    "WOH",
    "YEH",
  ]);

  const englishCount = tokens.filter((token) => englishWords.has(token)).length;
  const romanUrduCount = tokens.filter((token) =>
    romanUrduWords.has(token)
  ).length;

  if (tokens.length <= 2) {
    return englishCount === tokens.length && romanUrduCount === 0;
  }
  return englishCount >= 2 && englishCount > romanUrduCount;
}

function parseStructuredTranslations(
  responseText: string
): { id: number; text: string }[] | null {
  let cleaned = responseText.trim();
  if (cleaned.startsWith("```json")) cleaned = cleaned.slice(7);
  else if (cleaned.startsWith("```")) cleaned = cleaned.slice(3);
  if (cleaned.endsWith("```")) cleaned = cleaned.slice(0, -3);

  try {
    const parsed = JSON.parse(cleaned.trim()) as unknown;
    const items = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && "translations" in parsed
        ? (parsed as { translations?: unknown }).translations
        : null;
    if (!Array.isArray(items)) return null;

    return items
      .filter(
        (item): item is { id: number; text: string } =>
          Boolean(item) &&
          typeof item === "object" &&
          typeof (item as { id?: unknown }).id === "number" &&
          typeof (item as { text?: unknown }).text === "string" &&
          (item as { text: string }).text.trim().length > 0
      )
      .map((item) => ({ id: item.id, text: item.text.trim() }));
  } catch {
    return null;
  }
}

function normalizeTargetText(
  text: string,
  targetLanguage: string,
  fallbackText: string
): string {
  let normalized = text.trim();
  if (targetLanguage === "roman_urdu" && containsNonLatin(normalized)) {
    normalized = fallbackText.trim();
  }
  return targetLanguage === "roman_urdu"
    ? normalized.toUpperCase()
    : normalized;
}
