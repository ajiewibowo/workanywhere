/**
 * OpenAI GPT-4o-mini Pricing (Nov 2025)
 * 
 * Input:  $0.15 per 1M tokens → $0.00015 per 1K tokens
 * Output: $0.60 per 1M tokens → $0.00060 per 1K tokens
 */
export const PRICE_IN = Number(process.env.OPENAI_PRICE_INPUT_PER_1K ?? "0.00015");
export const PRICE_OUT = Number(process.env.OPENAI_PRICE_OUTPUT_PER_1K ?? "0.00060");

export interface TokenUsage {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
}

export function estimateCost({ inTokens, outTokens }: { inTokens: number; outTokens: number }): number {
  const cost = (inTokens * PRICE_IN + outTokens * PRICE_OUT) / 1000;
  return Number(cost.toFixed(6));
}

export function estimateCostFromUsage(usage: TokenUsage): number {
  return estimateCost({
    inTokens: usage.prompt_tokens,
    outTokens: usage.completion_tokens,
  });
}

