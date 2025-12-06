import type { SafetyCheckResult } from "./basic_checks";
import { checkTokenGrowth, checkInternalLinks, checkRepetition } from "./basic_checks";
import { aggregateRisks } from "./risk_score";

export type RewriteSafetyResult = {
  ok: boolean;
  score: number;
  reasons: string[];
};

export function runRewriteSafety(before: string, after: string): RewriteSafetyResult {
  const results: SafetyCheckResult[] = [
    checkTokenGrowth(before, after),
    checkInternalLinks(before, after),
    checkRepetition(after),
  ];

  const { score, reasons } = aggregateRisks(results);

  if (process.env.NODE_ENV === "development" && score > 0) {
    // eslint-disable-next-line no-console
    console.debug("[RewriteSafety]", { score, reasons });
  }

  return {
    ok: score < 5,
    score,
    reasons,
  };
}
