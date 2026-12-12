const ELEVENLABS_TRANSCRIPTION_URL =
  "https://api.elevenlabs.io/v1/speech-to-text";

export interface TimedSourceWord {
  text: string;
  start: number;
  end: number;
  language: string;
}

export interface TimedSourceSegment {
  text: string;
  start: number;
  end: number;
  language: string;
}

export interface SourceTranscriptionInput {
  audio: string;
  format: string;
  startTime?: number;
  elevenLabsApiKey?: string;
  openRouterApiKey?: string;
  siteUrl?: string;
}

export interface SourceTranscriptionOutput {
  text: string;
  words: TimedSourceWord[];
  segments: TimedSourceSegment[];
  language: string;
  provider: string;
}

interface SourceTranscriptionDependencies {
  fetcher?: typeof fetch;
}

interface ScribeWord {
  text?: string;
  start?: number;
  end?: number;
  type?: string;
}

interface ScribeResponse {
  text?: string;
  language_code?: string;
  words?: ScribeWord[];
}

export async function transcribeSourceAudio(
  input: SourceTranscriptionInput,
  dependencies: SourceTranscriptionDependencies = {}
): Promise<SourceTranscriptionOutput> {
  const fetcher = dependencies.fetcher ?? fetch;
  const startTime = input.startTime ?? 0;

  if (!input.elevenLabsApiKey) {
    if (input.openRouterApiKey) {
      return transcribeWithOpenRouter(input, fetcher, startTime);
    }
    throw new Error("No timed source transcription provider is configured");
  }

  try {
    return await transcribeWithScribe(input, fetcher, startTime);
  } catch (error) {
    if (input.openRouterApiKey) {
      return transcribeWithOpenRouter(input, fetcher, startTime);
    }
    throw error;
  }
}

async function transcribeWithScribe(
  input: SourceTranscriptionInput,
  fetcher: typeof fetch,
  startTime: number
): Promise<SourceTranscriptionOutput> {
  const form = new FormData();
  form.set(
    "file",
    new Blob([Buffer.from(input.audio, "base64")], {
      type: mimeTypeForFormat(input.format),
    }),
    `source.${input.format || "wav"}`
  );
  form.set("model_id", "scribe_v2");
  form.set("timestamps_granularity", "word");
  form.set("tag_audio_events", "false");
  form.set("diarize", "false");

  const response = await fetcher(ELEVENLABS_TRANSCRIPTION_URL, {
    method: "POST",
    headers: { "xi-api-key": input.elevenLabsApiKey! },
    body: form,
  });
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `elevenlabs/scribe-v2 transcription failed (${response.status}): ${detail.slice(0, 160)}`
    );
  }

  const payload = (await response.json()) as ScribeResponse;
  const language = payload.language_code || "unknown";
  const words = (payload.words ?? [])
    .filter(isTimedScribeWord)
    .map((word) => ({
      text: word.text!.trim(),
      start: round2(word.start! + startTime),
      end: round2(word.end! + startTime),
      language,
    }));

  if (words.length === 0) {
    throw new Error(
      "elevenlabs/scribe-v2 returned text without usable word timestamps"
    );
  }

  return {
    text: payload.text?.trim() || words.map((word) => word.text).join(" "),
    words,
    segments: groupTimedSourceWords(words),
    language,
    provider: "elevenlabs/scribe-v2",
  };
}

async function transcribeWithOpenRouter(
  input: SourceTranscriptionInput,
  fetcher: typeof fetch,
  startTime: number
): Promise<SourceTranscriptionOutput> {
  const response = await fetcher(
    "https://openrouter.ai/api/v1/audio/transcriptions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${input.openRouterApiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": input.siteUrl || "https://autocaption.app",
        "X-Title": "AutoCaption Generator",
      },
      body: JSON.stringify({
        model: "openai/whisper-large-v3",
        input_audio: { data: input.audio, format: input.format || "wav" },
        response_format: "verbose_json",
        timestamp_granularities: ["word", "segment"],
        temperature: 0,
      }),
    }
  );
  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `openrouter/whisper-large-v3 transcription failed (${response.status}): ${detail.slice(0, 160)}`
    );
  }

  const payload = (await response.json()) as {
    text?: string;
    language?: string;
    words?: Array<{ word?: string; text?: string; start?: number; end?: number }>;
  };
  const language = payload.language || "unknown";
  const words = (payload.words ?? [])
    .filter(
      (word) =>
        typeof (word.word ?? word.text) === "string" &&
        (word.word ?? word.text)!.trim().length > 0 &&
        Number.isFinite(word.start) &&
        Number.isFinite(word.end) &&
        word.end! >= word.start!
    )
    .map((word) => ({
      text: (word.word ?? word.text)!.trim(),
      start: round2(word.start! + startTime),
      end: round2(word.end! + startTime),
      language,
    }));

  if (words.length === 0) {
    throw new Error(
      "openrouter/whisper-large-v3 returned text without usable word timestamps"
    );
  }

  return {
    text: payload.text?.trim() || words.map((word) => word.text).join(" "),
    words,
    segments: groupTimedSourceWords(words),
    language,
    provider: "openrouter/whisper-large-v3",
  };
}

function isTimedScribeWord(word: ScribeWord): boolean {
  return (
    word.type === "word" &&
    typeof word.text === "string" &&
    word.text.trim().length > 0 &&
    Number.isFinite(word.start) &&
    Number.isFinite(word.end) &&
    word.end! >= word.start!
  );
}

function groupTimedSourceWords(words: TimedSourceWord[]): TimedSourceSegment[] {
  const segments: TimedSourceSegment[] = [];
  let group: TimedSourceWord[] = [];

  const flush = () => {
    if (group.length === 0) return;

    segments.push({
      text: group.map((word) => word.text).join(" "),
      start: group[0].start,
      end: group[group.length - 1].end,
      language: group[0].language,
    });
    group = [];
  };

  for (const word of words) {
    const previousWord = group[group.length - 1];
    if (previousWord && word.start - previousWord.end >= 0.75) {
      flush();
    }

    group.push(word);

    const endsSentence = /[.!?؟۔।]["')\]]*$/u.test(word.text);
    if (endsSentence || group.length >= 5) {
      flush();
    }
  }

  flush();
  return segments;
}

function mimeTypeForFormat(format: string): string {
  switch (format.toLowerCase()) {
    case "mp3":
      return "audio/mpeg";
    case "m4a":
    case "mp4":
      return "audio/mp4";
    case "webm":
      return "audio/webm";
    case "ogg":
      return "audio/ogg";
    case "flac":
      return "audio/flac";
    default:
      return "audio/wav";
  }
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}
