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

  // Relaxed growth policy for enhancement stage
  //
  // Growth ratio thresholds:
  // - <= 1.8 → SAFE
  // - <= 2.5 → WARNING but still safe
  // - > 2.5 → WARNING (logged, but not blocking)
  //
  const beforeLen = before?.length ?? 0;
  const afterLen = after?.length ?? 0;

  if (beforeLen > 0) {
    const growthRatio = afterLen / beforeLen;

    if (growthRatio > 2.5) {
      // Masih kita catat supaya kelihatan di logs,
      // tapi TIDAK mem-block safety. Reasoner yang putuskan.
      reasons.push("excessive-growth");
    } else if (growthRatio > 1.8) {
      reasons.push("growth-high-but-allowed");
    }
  }

  // Pisahkan kategori alasan:
  // 1. Soft growth reasons (warning only)
  // 2. Quality reasons (policy domain, bukan safety)
  // 3. Hard safety violations (berbahaya: toxic, nsfw, spam, dll)
  const softGrowthReasons = ["excessive-growth", "growth-high-but-allowed"];

  // Semua reason yang mulai dengan "QUALITY_FAIL" → ini milik policy, bukan safety
  const qualityReasonsPrefix = "QUALITY_FAIL";

  // Saat nentuin "hard violations", exclude dua kategori di atas
  const hardViolations = reasons.filter((r) => {
    if (softGrowthReasons.includes(r)) return false;
    if (r.startsWith(qualityReasonsPrefix)) return false;
    return true; // sisanya dianggap hard safety violation
  });

  // Kalau ada hardViolations → FAIL
  // Kalau cuma growth warnings + QUALITY_FAIL → OK
  const ok = hardViolations.length === 0;

  if (process.env.NODE_ENV === "development" && score > 0) {
    // eslint-disable-next-line no-console
    console.debug("[RewriteSafety]", {
      score,
      reasons,
      hardViolations,
      ok,
    });
  }

  return {
    ok,
    score,
    reasons,
  };
}
