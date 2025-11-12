import OpenAI from "openai";
import { TokenUsage } from "./cost";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export interface UsageResult<T> {
  ok: boolean;
  data?: T;
  usage?: TokenUsage;
  reason?: string;
}

/**
 * Wrapper for OpenAI chat completions that tracks token usage.
 */
export async function withUsage(
  fn: (client: OpenAI) => Promise<OpenAI.Chat.Completions.ChatCompletion>
): Promise<UsageResult<OpenAI.Chat.Completions.ChatCompletion>> {
  try {
    const response = await fn(client);
    const usage = response.usage
      ? {
          prompt_tokens: response.usage.prompt_tokens || 0,
          completion_tokens: response.usage.completion_tokens || 0,
          total_tokens: response.usage.total_tokens || 0,
        }
      : undefined;

    return {
      ok: true,
      data: response,
      usage,
    };
  } catch (e: any) {
    return {
      ok: false,
      reason: e?.message || "LLM error",
    };
  }
}

/**
 * Extract text from chat completion response.
 */
export function extractText(response: OpenAI.Chat.Completions.ChatCompletion): string {
  return response.choices[0]?.message?.content?.trim() || "";
}

