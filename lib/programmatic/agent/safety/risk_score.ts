import type { SafetyCheckResult } from "./basic_checks";

export function aggregateRisks(results: SafetyCheckResult[]) {
  let score = 0;
  const reasons: string[] = [];

  for (const r of results) {
    if (!r) continue;
    score += r.score;
    reasons.push(r.reason);
  }

  return { score, reasons };
}
