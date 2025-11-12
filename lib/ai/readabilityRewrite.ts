import OpenAI from "openai";
import { withUsage, extractText } from "./withUsage";
import { TokenUsage } from "./cost";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

/**
 * Rewrite markdown to improve Flesch readability while preserving structure.
 * - Keep all headings, links, and list hierarchy.
 * - Average sentence length target ~12 words (10–14).
 * - Prefer simple words and active voice.
 * - End each bullet item with a period.
 * - Maintain or slightly increase total word count (>= minWords).
 *
 * Returns the rewritten markdown string (not JSON).
 */
export async function rewriteForReadabilityMarkdown(input: {
  markdown: string;
  targetFlesch?: number; // default 60
  minWords?: number; // default 1100
}): Promise<{ ok: boolean; markdown?: string; reason?: string; usage?: TokenUsage }> {
  const targetFlesch = input.targetFlesch ?? 60;
  const minWords = input.minWords ?? 1100;

  const system = `
You rewrite markdown articles to improve readability without changing structure.
Hard rules:
- Keep headings (#, ##, ###), lists, links, and code blocks intact.
- Shorten sentences: average 10–14 words.
- Use simple, common words and active voice.
- Avoid nominalizations ("utilization" -> "use").
- End every bullet item with a period.
- Keep total words >= ${minWords}.
- Do NOT return explanations—return ONLY the final markdown.
`.trim();

  const user = `
Target Flesch Reading Ease: ~${targetFlesch}
Rewrite the following markdown accordingly.

---BEGIN---
${input.markdown}
---END---
`.trim();

  const result = await withUsage((client) =>
    client.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.4,
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
    })
  );

  if (!result.ok || !result.data) {
    return { ok: false, reason: result.reason || "Rewrite call failed" };
  }

  const out = extractText(result.data);
  if (!out) return { ok: false, reason: "Empty rewrite response", usage: result.usage };
  return { ok: true, markdown: out, usage: result.usage };
}

