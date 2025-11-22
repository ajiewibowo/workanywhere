import OpenAI from "openai";
import { TokenUsage } from "./cost";
import { 
  type AIProvider, 
  createClientFromEnv, 
  selectHybridProvider, 
  getAlternateProvider,
  getProviderApiKey 
} from "./provider";
import { getModelForUseCase } from "./config";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

export interface UsageResult<T> {
  ok: boolean;
  data?: T;
  usage?: TokenUsage;
  reason?: string;
  provider?: AIProvider;
  usedFallback?: boolean;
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
 * Hybrid wrapper with fallback mechanism
 * Tries primary provider first, falls back to alternate if it fails
 */
export async function withHybridUsage(
  fn: (client: OpenAI, provider: AIProvider) => Promise<OpenAI.Chat.Completions.ChatCompletion>,
  options?: {
    useCase?: 'outline' | 'draft' | 'enrichment' | 'rewrite' | 'article';
    logPrefix?: string;
  }
): Promise<UsageResult<OpenAI.Chat.Completions.ChatCompletion> & { provider: AIProvider; usedFallback: boolean }> {
  const { useCase = 'enrichment', logPrefix = '[hybrid-ai]' } = options || {};
  
  // Select primary provider based on hybrid routing
  const { provider: primaryProvider } = selectHybridProvider();
  const alternateProvider = getAlternateProvider(primaryProvider);
  
  // Verify API keys are available
  const primaryKey = getProviderApiKey(primaryProvider);
  const alternateKey = getProviderApiKey(alternateProvider);
  
  if (!primaryKey && !alternateKey) {
    throw new Error(`Missing API keys for both providers. Need at least one of: DEEPSEEK_API_KEY or OPENAI_API_KEY`);
  }
  
  // Try primary provider first
  if (primaryKey) {
    try {
      console.log(`${logPrefix} Using ${primaryProvider.toUpperCase()} for ${useCase}`);
      const primaryClient = createClientFromEnv(primaryProvider);
      const response = await fn(primaryClient as any, primaryProvider);
      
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
        provider: primaryProvider,
        usedFallback: false,
      };
    } catch (error: any) {
      console.warn(`${logPrefix} ${primaryProvider.toUpperCase()} failed: ${error?.message || 'Unknown error'}`);
      
      // Fallback to alternate provider
      if (alternateKey) {
        try {
          console.log(`${logPrefix} Falling back to ${alternateProvider.toUpperCase()}`);
          const alternateClient = createClientFromEnv(alternateProvider);
          const response = await fn(alternateClient as any, alternateProvider);
          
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
            provider: alternateProvider,
            usedFallback: true,
          };
        } catch (fallbackError: any) {
          return {
            ok: false,
            reason: `Both providers failed. Primary (${primaryProvider}): ${error?.message || 'Unknown'}. Fallback (${alternateProvider}): ${fallbackError?.message || 'Unknown'}`,
            provider: primaryProvider,
            usedFallback: true,
          };
        }
      }
      
      // No fallback available
      return {
        ok: false,
        reason: error?.message || "LLM error",
        provider: primaryProvider,
        usedFallback: false,
      };
    }
  }
  
  // Primary key missing, use alternate
  if (alternateKey) {
    try {
      console.log(`${logPrefix} Using ${alternateProvider.toUpperCase()} (primary unavailable)`);
      const alternateClient = createClientFromEnv(alternateProvider);
      const response = await fn(alternateClient as any, alternateProvider);
      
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
        provider: alternateProvider,
        usedFallback: true,
      };
    } catch (error: any) {
      return {
        ok: false,
        reason: error?.message || "LLM error",
        provider: alternateProvider,
        usedFallback: true,
      };
    }
  }
  
  throw new Error('No API keys available for any provider');
}

/**
 * Extract text from chat completion response.
 */
export function extractText(response: OpenAI.Chat.Completions.ChatCompletion): string {
  return response.choices[0]?.message?.content?.trim() || "";
}

