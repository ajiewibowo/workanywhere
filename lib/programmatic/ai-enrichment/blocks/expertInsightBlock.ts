// lib/programmatic/ai-enrichment/blocks/expertInsightBlock.ts

import { EnrichmentContext } from "../context";
import { buildEnrichmentPrompt } from "../promptTemplates";
import { callExpertInsightLLM } from "../llm";

export type ExpertInsightBlock = {
  id: string;
  type: "expert_insight";
  content: string;
  sourcePrompt: string;
};

/**
 * Expert Insight Block generator (V1 LLM-backed).
 *
 * Kontrak penting:
 * - Selalu mengembalikan block valid, TIDAK PERNAH throw ke caller.
 * - Kalau LLM ready (OPENAI_API_KEY ada dan request sukses):
 *   - content berisi insight nyata dari model.
 * - Kalau LLM tidak ada / error:
 *   - content berisi placeholder aman dari callExpertInsightLLM.
 */
export async function generateExpertInsightBlock(
  context: EnrichmentContext
): Promise<ExpertInsightBlock> {
  const prompt = buildEnrichmentPrompt(context);

  const id = `expert_insight_${context.keywordSlug || "unknown"}`;

  // Panggil LLM dengan guardrail di dalam callExpertInsightLLM.
  // - Kalau API key tidak ada → return placeholder.
  // - Kalau error / response aneh → juga return placeholder.
  const content = await callExpertInsightLLM(prompt, {
    maxChars: 1200,
  });

  return {
    id,
    type: "expert_insight",
    content,
    sourcePrompt: prompt,
  };
}
