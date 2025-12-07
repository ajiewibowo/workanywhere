/**
 * Evaluator v2 — Structured Page-Level Scoring
 * Phase 24 — STEP 2 (LLM Integration)
 */

import OpenAI from "openai";
import fs from "fs";
import path from "path";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export type EvaluatorV2Output = {
  clarity_score: number;
  structure_score: number;
  factual_depth_score: number;
  seo_score: number;
  alignment_score: number;
  overall_score: number;

  flags: string[];
  reasons: string[];
};

function loadPrompt(): string {
  const fp = path.join(
    process.cwd(),
    "lib/programmatic/agent/evaluator/prompts/evaluator-v2.md"
  );
  return fs.readFileSync(fp, "utf8");
}

/**
 * Heuristic fallback (STEP 1)
 * Digunakan jika JSON parsing gagal atau LLM error.
 */
function heuristicEvaluate(original: string, rewritten: string): EvaluatorV2Output {
  const flags: string[] = [];
  const reasons: string[] = [];

  if (!rewritten.includes("Overview")) flags.push("missing_overview");
  if (!rewritten.includes("Responsibilities")) flags.push("missing_responsibilities");
  if (!rewritten.includes("Skills")) flags.push("missing_skills");

  const growthRatio = rewritten.length / Math.max(original.length, 1);
  if (growthRatio > 2.5) flags.push("excessive_growth");

  const clarity_score = 6;
  const structure_score = flags.length > 0 ? 5 : 7;
  const factual_depth_score = rewritten.includes("Key Insights") ? 7 : 4;
  const seo_score = rewritten.includes("##") ? 6 : 4;
  const alignment_score = 6;

  const overall_score =
    (clarity_score + structure_score + factual_depth_score + seo_score + alignment_score) /
    5;

  return {
    clarity_score,
    structure_score,
    factual_depth_score,
    seo_score,
    alignment_score,
    overall_score,
    flags,
    reasons,
  };
}

/**
 * LLM Evaluator v2
 */
async function llmEvaluate(original: string, rewritten: string): Promise<EvaluatorV2Output> {
  const prompt = loadPrompt();

  const msg = await client.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.1,
    messages: [
      {
        role: "system",
        content: prompt,
      },
      {
        role: "user",
        content: JSON.stringify({
          original_content: original,
          rewritten_content: rewritten,
        }),
      },
    ],
  });

  const raw = msg.choices[0]?.message?.content ?? "{}";

  try {
    return JSON.parse(raw) as EvaluatorV2Output;
  } catch (e) {
    console.warn("[EvaluatorV2] JSON parse failed → fallback heuristic");
    return heuristicEvaluate(original, rewritten);
  }
}

/**
 * PUBLIC API: Evaluator v2
 */
export async function evaluateRewriteV2(original: string, rewritten: string) {
  try {
    const llm = await llmEvaluate(original, rewritten);

    // Ensure overall score exists
    if (!llm.overall_score) {
      llm.overall_score =
        (llm.clarity_score +
          llm.structure_score +
          llm.factual_depth_score +
          llm.seo_score +
          llm.alignment_score) /
        5;
    }

    return llm;
  } catch (e) {
    console.warn("[EvaluatorV2] Error, fallback triggered:", e);
    return heuristicEvaluate(original, rewritten);
  }
}

