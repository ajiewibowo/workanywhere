// lib/programmatic/agent/reasoner/reasoner-v1.ts

export type ReasonerInput = {
  draft: string;
  evaluation: any;
  policy: any;
  safety: any;
  reasons: string[];
};

export type ReasonerOutput = {
  decision: "AUTO_PUBLISH" | "NEEDS_REWRITE" | "EDITORIAL_REVIEW" | "BLOCKED";
  decisionReasons: string[];
};

export function runReasoner(input: ReasonerInput): ReasonerOutput {
  const { evaluation, policy, safety, reasons } = input;

  // SAFETY BLOCKER
  if (safety?.status === "fail" || safety?.violations?.length > 0) {
    return {
      decision: "BLOCKED",
      decisionReasons: ["BLOCKED: safety violation"],
    };
  }

  // Check safety.ok (from runRewriteSafety)
  if (safety?.ok === false) {
    return {
      decision: "BLOCKED",
      decisionReasons: ["BLOCKED: safety check failed"],
    };
  }

  // NEEDS REWRITE
  if (policy?.pass === false || evaluation?.weightedScore < 6.2) {
    return {
      decision: "NEEDS_REWRITE",
      decisionReasons: ["NEEDS_REWRITE: poor quality"],
    };
  }

  // Use overall_score from evaluator
  const score = evaluation?.overall_score ?? 0;

  // NEEDS REWRITE (using overall_score)
  if (score < 6.2) {
    return {
      decision: "NEEDS_REWRITE",
      decisionReasons: ["NEEDS_REWRITE: poor quality"],
    };
  }

  // EDITORIAL REVIEW borderline case
  if (score >= 6.2 && score < 7.2) {
    return {
      decision: "EDITORIAL_REVIEW",
      decisionReasons: ["EDITORIAL_REVIEW: borderline quality"],
    };
  }

  // AUTO-PUBLISH
  return {
    decision: "AUTO_PUBLISH",
    decisionReasons: ["AUTO_PUBLISH: high quality"],
  };
}

