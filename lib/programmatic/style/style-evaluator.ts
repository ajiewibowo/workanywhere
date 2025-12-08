// lib/programmatic/style/style-evaluator.ts
// Phase 30 – Style Evaluator v1
// AJIE SAFE MODE: deterministic, server-only, no randomness

import { readFileSync } from "fs";
import path from "path";

export interface StyleEvaluationResult {
  styleScore: number; // consistency with StyleSpec
  clarityScore: number; // clarity & smoothness
  toneScore: number; // friendly-expert alignment
  readabilityScore: number; // sentence & paragraph readability
  diagnostics: string[]; // optional notes from evaluator
}

export interface EvaluateStyleParams {
  markdown: string;
  debug?: boolean;
}

export const loadStyleSpec = (): string => {
  const specPath = path.join(
    process.cwd(),
    "lib/programmatic/style/style-spec-v1.md"
  );
  return readFileSync(specPath, "utf8");
};

/**
 * Core evaluator
 * - Reads StyleSpec
 * - Sends markdown + spec to LLM
 * - Returns style scores (0–10)
 */
export async function evaluateStyle({
  markdown,
  debug = false,
}: EvaluateStyleParams): Promise<StyleEvaluationResult> {
  const styleSpec = loadStyleSpec();

  // 🧠 Prompt skeleton — DO NOT modify structure
  const prompt = `
You are WA.pro's Style Evaluator Engine.

Evaluate the following markdown based on the official StyleSpec.
Do NOT rewrite or fix the content — only evaluate.
Return numeric scores (0–10) for:

- style_consistency_score
- clarity_smoothness_score
- tone_alignment_score
- readability_score

You must output a JSON object ONLY.

---

## STYLE SPEC

${styleSpec}

---

## CONTENT TO EVALUATE

${markdown}
`;

  const response = await callEvaluationModel(prompt, debug);

  if (debug) {
    console.log("[style-evaluator] raw response:", response);
  }

  // Safety parse
  let json: any;
  try {
    // Try to extract JSON from response (handle markdown code blocks)
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      json = JSON.parse(jsonMatch[0]);
    } else {
      throw new Error("No JSON found in response");
    }
  } catch {
    json = {
      style_consistency_score: 5,
      clarity_smoothness_score: 5,
      tone_alignment_score: 5,
      readability_score: 5,
      diagnostics: ["json_parse_failed"],
    };
  }

  return {
    styleScore: json.style_consistency_score ?? 5,
    clarityScore: json.clarity_smoothness_score ?? 5,
    toneScore: json.tone_alignment_score ?? 5,
    readabilityScore: json.readability_score ?? 5,
    diagnostics: json.diagnostics ?? [],
  };
}

/**
 * Real model call for evaluation
 * Uses gpt-4o-mini with low temperature for deterministic results
 */
async function callEvaluationModel(
  prompt: string,
  debug: boolean
): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    if (debug) {
      console.warn(
        "[style-evaluator] OPENAI_API_KEY not set, returning baseline scores"
      );
    }
    return JSON.stringify({
      style_consistency_score: 6.5,
      clarity_smoothness_score: 6.5,
      tone_alignment_score: 6.5,
      readability_score: 6.5,
      diagnostics: ["api_key_not_set"],
    });
  }

  try {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0.1, // Very low for deterministic evaluation
        max_tokens: 200,
        messages: [
          {
            role: "system",
            content:
              "You are WA.pro's Style Evaluator. Return ONLY valid JSON with numeric scores (0-10) for style_consistency_score, clarity_smoothness_score, tone_alignment_score, and readability_score.",
          },
          { role: "user", content: prompt },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const json = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };

    return json.choices?.[0]?.message?.content ?? "";
  } catch (error: any) {
    if (debug) {
      console.error("[style-evaluator] API call failed:", error.message);
    }
    // Return baseline scores on error
    return JSON.stringify({
      style_consistency_score: 6.5,
      clarity_smoothness_score: 6.5,
      tone_alignment_score: 6.5,
      readability_score: 6.5,
      diagnostics: [`api_error:${error.message}`],
    });
  }
}
