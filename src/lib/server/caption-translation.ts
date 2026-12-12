import {
  buildTranslationInput,
  buildTranslationPrompt,
  parseTranslationResponseResult,
} from "@/lib/translation-prompts";

export interface SourceCaption {
  index: number;
  start: number;
  end: number;
  text: string;
}

interface CaptionTranslationInput {
  captions: SourceCaption[];
  targetLanguage: string;
  apiKey: string;
  siteUrl?: string;
}

interface CaptionTranslationDependencies {
  fetcher?: typeof fetch;
}

const PRIMARY_MODEL = "google/gemini-2.5-flash";
const REPAIR_MODEL = "openai/gpt-4o-mini";
const FINAL_REPAIR_MODEL = "openai/gpt-4.1";
const PROVIDER_TIMEOUT_MS = 45_000;

export async function translateCaptionTrack(
  input: CaptionTranslationInput,
  dependencies: CaptionTranslationDependencies = {}
): Promise<SourceCaption[]> {
  if (input.captions.length === 0) return [];

  const fetcher = dependencies.fetcher ?? fetch;
  const firstResponse = await requestTranslations(
    input.captions,
    input.targetLanguage,
    input.apiKey,
    input.siteUrl,
    PRIMARY_MODEL,
    fetcher
  ).catch(() =>
    requestTranslations(
      input.captions,
      input.targetLanguage,
      input.apiKey,
      input.siteUrl,
      REPAIR_MODEL,
      fetcher
    )
  );
  const firstResult = parseTranslationResponseResult(
    input.captions,
    firstResponse,
    input.targetLanguage
  );

  if (firstResult.complete) return firstResult.captions;

  const invalidIds = new Set(firstResult.invalidIds);
  const invalidSource = input.captions.filter((caption) =>
    invalidIds.has(caption.index)
  );
  if (invalidSource.length === 0) {
    throw new Error("Translation returned an invalid caption ID set");
  }

  const repairResponse = await requestTranslations(
    invalidSource,
    input.targetLanguage,
    input.apiKey,
    input.siteUrl,
    REPAIR_MODEL,
    fetcher
  );
  const repairResult = parseTranslationResponseResult(
    invalidSource,
    repairResponse,
    input.targetLanguage
  );
  const finalRepairedById = new Map<number, string>();
  if (!repairResult.complete) {
    const remainingIds = new Set(repairResult.invalidIds);
    const remainingSource = invalidSource.filter((caption) =>
      remainingIds.has(caption.index)
    );
    const finalResponse = await requestTranslations(
      remainingSource,
      input.targetLanguage,
      input.apiKey,
      input.siteUrl,
      FINAL_REPAIR_MODEL,
      fetcher
    );
    const finalResult = parseTranslationResponseResult(
      remainingSource,
      finalResponse,
      input.targetLanguage
    );
    if (!finalResult.complete) {
      throw new Error(
        `Translation could not repair caption IDs: ${finalResult.invalidIds.join(", ")}`
      );
    }
    for (const caption of finalResult.captions) {
      finalRepairedById.set(caption.index, caption.text);
    }
  }

  const repairedById = new Map(
    repairResult.captions.map((caption) => [caption.index, caption.text])
  );
  const firstById = new Map(
    firstResult.captions.map((caption) => [caption.index, caption.text])
  );

  return input.captions.map((source) => ({
    index: source.index,
    start: source.start,
    end: source.end,
    text:
      finalRepairedById.get(source.index) ??
      repairedById.get(source.index) ??
      firstById.get(source.index) ??
      source.text,
  }));
}

async function requestTranslations(
  captions: SourceCaption[],
  targetLanguage: string,
  apiKey: string,
  siteUrl: string | undefined,
  model: string,
  fetcher: typeof fetch
): Promise<string> {
  const response = await fetcher(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": siteUrl || "https://autocaption.app",
        "X-Title": "AutoCaption Generator",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "user",
            content: buildTranslationPrompt(
              buildTranslationInput(captions),
              targetLanguage
            ),
          },
        ],
        temperature: 0,
        max_tokens: 8192,
      }),
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `${model} translation failed (${response.status}): ${detail.slice(0, 160)}`
    );
  }

  const payload = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = payload.choices?.[0]?.message?.content?.trim();
  if (!content) throw new Error(`${model} returned an empty translation`);
  return content;
}
