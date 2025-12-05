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
  const prompt = buildEnrichmentPrompt(
    context,
    {
      purpose: "Generate an expert-level insight block for a remote career role page.",
      maxTokens: 200,
    },
    `
Produce a single "Expert Insight" section for this role.

Requirements:
- Explain 1–3 nuanced points that experienced professionals in this role usually learn the hard way.
- Focus on remote-work realities, collaboration, and hiring expectations.
- Do NOT repeat the full overview. Add depth, not repetition.
- Avoid buzzwords and fluff. Be concrete and practical.
- Write in 2–3 short paragraphs.
- Do NOT mention WA.pro explicitly.
- Do NOT use headings, just plain paragraphs.
`.trim()
  );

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
