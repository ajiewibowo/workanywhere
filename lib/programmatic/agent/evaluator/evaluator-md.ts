import OpenAI from "openai";
import { EvaluatorResult, WeightedScores } from "./types";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// --- Stable JSON parser ---
function safeParseJSON(text: string): any {
  try {
    return JSON.parse(text);
  } catch {
    // clean trailing commas or markdown
    const cleaned = text
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .replace(/,\s*}/g, "}")
      .replace(/,\s*]/g, "]");
    return JSON.parse(cleaned);
  }
}

// Weighted scoring system (more stable)
function computeWeightedScore(scores: WeightedScores): number {
  return (
    scores.semantic * 0.4 +
    scores.factual * 0.25 +
    scores.structure * 0.25 +
    scores.clarity * 0.1
  );
}

export async function evaluateRewrite(
  before: string,
  after: string
): Promise<EvaluatorResult> {
  const prompt = `
You are an SEO-quality evaluator. Compare BEFORE vs AFTER content.

Return STRICT JSON with fields:
{
  "semantic_drift_score": 0-10,
  "factuality_score": 0-10,
  "structure_score": 0-10,
  "clarity_score": 0-10,
  "overall_score": 0-10,
  "confidence": 0-1,
  "reasons": []
}

Rules:
- semantic_drift_score = similarity to original meaning (lower = worse drift)
- factuality_score = hallucination or fact mismatch detection
- structure_score = preservation or improvement of SEO structure
- clarity_score = readability & cohesion
- overall_score = weighted average:
    semantic(40%) + factual(25%) + structure(25%) + clarity(10%)

Respond ONLY with valid JSON.

BEFORE:
${before}

AFTER:
${after}
`;

  const res1 = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    temperature: 0,
  });

  // Attempt #1
  let parsed = null;
  try {
    parsed = safeParseJSON(res1.choices[0].message.content || "{}");
  } catch {
    // Attempt #2 with re-ask
    const res2 = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: prompt }],
      temperature: 0,
    });
    parsed = safeParseJSON(res2.choices[0].message.content || "{}");
  }

  // If any field missing → fallback to safe default 5
  const safeScores: EvaluatorResult = {
    semantic_drift_score: parsed.semantic_drift_score ?? 5,
    factuality_score: parsed.factuality_score ?? 5,
    structure_score: parsed.structure_score ?? 5,
    clarity_score: parsed.clarity_score ?? 5,
    overall_score: parsed.overall_score ?? 5,
    confidence: parsed.confidence ?? 0.5,
    reasons: parsed.reasons ?? ["Evaluator fallback mode used"],
  };

  // Compute stable weighted overall score
  safeScores.overall_score = computeWeightedScore({
    semantic: safeScores.semantic_drift_score,
    factual: safeScores.factuality_score,
    structure: safeScores.structure_score,
    clarity: safeScores.clarity_score,
  });

  return safeScores;
}
