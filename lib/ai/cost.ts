/**
 * Multi-Provider AI Pricing
 * 
 * OpenAI GPT-4o-mini Pricing:
 * - Input:  $0.15 per 1M tokens → $0.00015 per 1K tokens
 * - Output: $0.60 per 1M tokens → $0.00060 per 1K tokens
 * 
 * DeepSeek Chat Pricing:
 * - Input:  $0.14 per 1M tokens → $0.00014 per 1K tokens
 * - Output: $0.28 per 1M tokens → $0.00028 per 1K tokens
 */

import { getDefaultProvider, type AIProvider } from "./provider";

/**
 * Get pricing for a specific provider
 */
export function getProviderPricing(provider?: AIProvider): { input: number; output: number } {
  const p = provider || getDefaultProvider();
  
  if (p === "deepseek") {
    return {
      input: Number(process.env.DEEPSEEK_PRICE_INPUT_PER_1K ?? "0.00014"),
      output: Number(process.env.DEEPSEEK_PRICE_OUTPUT_PER_1K ?? "0.00028"),
    };
  }
  
  // Default: OpenAI
  return {
    input: Number(process.env.OPENAI_PRICE_INPUT_PER_1K ?? "0.00015"),
    output: Number(process.env.OPENAI_PRICE_OUTPUT_PER_1K ?? "0.00060"),
  };
}

/**
 * Get default pricing based on active provider
 */
const defaultProvider = getDefaultProvider();
const defaultPricing = getProviderPricing(defaultProvider);

export const PRICE_IN = defaultPricing.input;
export const PRICE_OUT = defaultPricing.output;

export interface TokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

/**
 * Estimate cost for given tokens using provider-specific pricing
 */
export function estimateCost(
  { inTokens, outTokens, provider }: { inTokens: number; outTokens: number; provider?: AIProvider }
): number {
  const pricing = getProviderPricing(provider);
  const cost = (inTokens * pricing.input + outTokens * pricing.output) / 1000;
  return Number(cost.toFixed(6));
}

/**
 * Estimate cost from usage object
 */
export function estimateCostFromUsage(usage: TokenUsage, provider?: AIProvider): number {
  return estimateCost({
    inTokens: usage.prompt_tokens,
    outTokens: usage.completion_tokens,
    provider,
  });
}

/**
 * Compare costs between two providers
 */
export function compareProviderCosts(
  inTokens: number,
  outTokens: number,
  provider1: AIProvider,
  provider2: AIProvider
): {
  cost1: number;
  cost2: number;
  savings: number;
  savingsPercentage: number;
} {
  const cost1 = estimateCost({ inTokens, outTokens, provider: provider1 });
  const cost2 = estimateCost({ inTokens, outTokens, provider: provider2 });
  const savings = cost1 - cost2;
  const savingsPercentage = cost1 > 0 ? (savings / cost1) * 100 : 0;

  return {
    cost1,
    cost2,
    savings,
    savingsPercentage: Number(savingsPercentage.toFixed(2)),
  };
}

