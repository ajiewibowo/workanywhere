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
export function buildEnrichmentPrompt(context: EnrichmentContext) {
  return `
You are the WA.pro LLM Enrichment Engine.

Purpose: Generate an "Expert Insight" block that adds senior-level nuance to a remote career role page.

Output rules:
- Write EXACTLY 2 paragraphs, each 2–3 sentences.
- Total length target: 140–180 words.
- End the text cleanly with a full stop.
- Do NOT repeat the overview or restate the question.
- Do NOT mention WA.pro, AI, statistics, or company names.
- Do NOT invent facts. Keep everything general and practical.
- Style: concise, senior, remote-specific, insightful, non-fluffy.

Content rules:
- Explain 1–2 subtle challenges that professionals in this role learn only after real experience.
- Focus on remote realities: async collaboration, communication clarity, stakeholder alignment, autonomy, cross-time-zone decision-making.
- Add 1 hiring insight: what remote-first companies expect from candidates in this role.

Context (JSON, read-only):

\`\`\`json
${JSON.stringify(context, null, 2)}
\`\`\`

Task:

Write 2 paragraphs of expert insight following the rules above.

`;
}
