// lib/programmatic/ai-enrichment/promptTemplates.ts

import { EnrichmentContext } from "./context";

export type EnrichmentPromptConfig = {
  purpose: string;
  maxTokens?: number;
};

const DEFAULT_MAX_TOKENS = 200;

/**
 * Membangun prompt standar untuk semua AI enrichment task.
 *
 * NOTE:
 * - Fungsi ini TIDAK memanggil API apa pun.
 * - Hanya membuat string prompt yang konsisten & bisa di-audit.
 */
export function buildEnrichmentPrompt(
  context: EnrichmentContext,
  config: EnrichmentPromptConfig,
  taskInstructions: string
): string {
  const maxTokens = config.maxTokens ?? DEFAULT_MAX_TOKENS;

  const safeContext = {
    keywordSlug: context.keywordSlug,
    keyword: context.keyword,
    overview: context.overview,
    problems: context.problems,
    gettingStarted: context.gettingStarted,
    skills: context.skills,
    titles: context.titles,
    subqueries: context.subqueries,
    faq: context.faq,
    brandContext: context.brandContext,
    lastUpdatedISO: context.lastUpdatedISO,
  };

  return [
    `You are the WA.pro LLM Enrichment Engine.`,
    ``,
    `Purpose: ${config.purpose}`,
    ``,
    `Global rules:`,
    `- Do NOT hallucinate.`,
    `- Do NOT invent statistics or company names.`,
    `- Keep WA.pro tone: helpful, neutral, concise, data-aware.`,
    `- Use short paragraphs (2–3 sentences per paragraph).`,
    `- Maximum ~${maxTokens} tokens.`,
    `- Do NOT repeat the question.`,
    `- Do NOT mention that you are an AI.`,
    ``,
    `Context (JSON, read-only):`,
    "```json",
    JSON.stringify(safeContext, null, 2),
    "```",
    ``,
    `Task:`,
    taskInstructions.trim(),
  ].join("\n");
}
