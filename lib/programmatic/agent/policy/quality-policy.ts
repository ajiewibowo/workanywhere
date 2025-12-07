import type { EvaluatorResult } from "@/lib/programmatic/agent/evaluator/types";

// Default policy config – simple & tweakable
const MIN_OVERALL_SCORE = 6.2;
const BANNED_MARKERS = ["repetition-detected"];

export interface QualityPolicyResult {
  pass: boolean;
  policyReasons: string[];
}

export function runQualityPolicy(
  evaluator: EvaluatorResult,
  reasons: string[]
): QualityPolicyResult {
  const policyReasons: string[] = [];
  let pass = true;

  const overall = Number.isFinite(evaluator.overall_score)
    ? evaluator.overall_score
    : NaN;

  if (!Number.isFinite(overall)) {
    pass = false;
    policyReasons.push("QUALITY_FAIL: missing evaluator overall score");
  } else if (overall < MIN_OVERALL_SCORE) {
    pass = false;
    policyReasons.push(
      `QUALITY_FAIL: overall score too low (${overall.toFixed(
        2
      )} < ${MIN_OVERALL_SCORE})`
    );
  }

  for (const marker of BANNED_MARKERS) {
    if (reasons.some((r) => r.includes(marker))) {
      pass = false;
      policyReasons.push(
        `QUALITY_FAIL: banned marker detected ("${marker}")`
      );
    }
  }

  return { pass, policyReasons };
}
