/**
 * Shared prompt builders for AI article generation
 */

export interface Gpt5ExpansionPromptParams {
  topic: string;
  outlineJson: string; // JSON string of outline
  miniDraft: string; // Markdown string
}

/**
 * Build GPT-5 expansion prompt with topic, outline, and mini draft
 */
export function buildGpt5ExpansionPrompt({
  topic,
  outlineJson,
  miniDraft,
}: Gpt5ExpansionPromptParams): string {
  return `You are a professional content writer.

Expand the following outline + draft into a 1,300–1,600 word article.
- Keep facts intact, natural tone, no repetition.
- Use transitions, examples, and subheadings.
- Target readability score 60–70.
- Markdown format only.

# Topic

${topic}

# Outline (JSON)

${outlineJson}

# Mini Draft (Markdown)

${miniDraft}
`;
}

