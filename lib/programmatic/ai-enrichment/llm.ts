// lib/programmatic/ai-enrichment/llm.ts

const EXPERT_INSIGHT_FALLBACK =
  "TODO: Expert Insight block will be generated here by the LLM enrichment engine. This is a safe placeholder when the AI call is not available.";

/**
 * Ambil OpenAI API key dari environment.
 * Kalau tidak ada → kita treat sebagai mode "no-LLM" dan selalu fallback.
 */
export function getOpenAIApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY?.trim();

  if (!key) {
    return null;
  }

  return key;
}

type CallLLMOptions = {
  maxChars?: number;
};

/**
 * Memanggil LLM khusus untuk Expert Insight.
 *
 * Kontrak penting:
 * - TIDAK PERNAH throw keluar. Semua error ditelan dan diganti placeholder.
 * - Kalau tidak ada API key → langsung return placeholder.
 * - Kalau request gagal / response aneh → return placeholder.
 */
export async function callExpertInsightLLM(
  prompt: string,
  options: CallLLMOptions = {}
): Promise<string> {
  const apiKey = getOpenAIApiKey();

  if (!apiKey) {
    // Mode "silent degrade": tidak ada key → jangan bikin error, cukup placeholder.
    // Jangan spam log di production, tapi boleh tulis 1 log kecil di dev kalau perlu.
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[ExpertInsightLLM] OPENAI_API_KEY is not set. Falling back to placeholder content."
      );
    }
    return EXPERT_INSIGHT_FALLBACK;
  }

  const maxChars = options.maxChars ?? 1200;

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "user",
            content: prompt,
          },
        ],
        max_tokens: 400,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      if (process.env.NODE_ENV !== "production") {
        console.error(
          "[ExpertInsightLLM] OpenAI API responded with non-OK status:",
          response.status,
          await safeReadErrorBody(response)
        );
      }
      return EXPERT_INSIGHT_FALLBACK;
    }

    const json = (await response.json()) as {
      choices?: Array<{
        message?: { content?: string };
        text?: string;
      }>;
    };

    const rawContent: string | undefined =
      json?.choices?.[0]?.message?.content ?? json?.choices?.[0]?.text;

    if (!rawContent || typeof rawContent !== "string") {
      if (process.env.NODE_ENV !== "production") {
        console.error(
          "[ExpertInsightLLM] No usable content in OpenAI response.",
          JSON.stringify(json, null, 2)
        );
      }
      return EXPERT_INSIGHT_FALLBACK;
    }

    // Hard limit panjang konten supaya tidak terlalu bablas.
    const trimmed = rawContent.trim();
    if (trimmed.length > maxChars) {
      return trimmed.slice(0, maxChars).trim();
    }

    return trimmed;
  } catch (error) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[ExpertInsightLLM] Unexpected error when calling OpenAI:", error);
    }
    return EXPERT_INSIGHT_FALLBACK;
  }
}

/**
 * Helper kecil supaya logging error body tidak nge-throw lagi.
 */
async function safeReadErrorBody(response: Response): Promise<string> {
  try {
    const text = await response.text();
    return text;
  } catch {
    return "<failed-to-read-error-body>";
  }
}
