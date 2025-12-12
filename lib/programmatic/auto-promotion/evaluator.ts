// lib/programmatic/auto-promotion/evaluator.ts

import { AUTO_PROMOTION_CONFIG } from "./config";
import { KeywordPromotionStatus } from "./status";
import type {
  CanonicalHealth,
  KeywordSignals,
  KeywordPromotionRecord,
  PromotionDecision,
} from "./types";

function daysBetween(dateA: string, dateB: string): number {
  // date format: YYYY-MM-DD
  const a = new Date(dateA + "T00:00:00Z").getTime();
  const b = new Date(dateB + "T00:00:00Z").getTime();
  const diff = Math.floor((b - a) / (1000 * 60 * 60 * 24));
  return diff;
}

export function evaluateKeywordPromotion(input: {
  today: string; // YYYY-MM-DD (provided by caller for determinism)
  record: KeywordPromotionRecord;
  signals: KeywordSignals;
  canonical: CanonicalHealth;
}): PromotionDecision {
  const { today, record, signals, canonical } = input;

  const reasons: string[] = [];
  const from = record.status;

  // Gate 1: canonical health
  if (!canonical.isHealthy) {
    reasons.push("canonical_not_healthy");
    return {
      slug: record.slug,
      from,
      to: KeywordPromotionStatus.NOINDEX,
      shouldUpdate: from !== KeywordPromotionStatus.NOINDEX,
      reasons,
    };
  }
  reasons.push("canonical_healthy");

  // Helper: internal threshold gate (v1 minimal)
  const t = AUTO_PROMOTION_CONFIG.thresholds;

  const passesInternal =
    signals.pageViews7d >= t.pageViews7d &&
    signals.avgTimeOnPageSeconds >= t.avgTimeOnPageSeconds &&
    signals.jobClickCount >= t.jobClickCount;

  if (passesInternal) reasons.push("passes_internal_thresholds");
  else reasons.push("fails_internal_thresholds");

  // Rollback rules only apply if currently indexed
  if (from === KeywordPromotionStatus.INDEXED) {
    const ctr = signals.serpCtrPercent;
    if (typeof ctr === "number" && ctr < AUTO_PROMOTION_CONFIG.rollback.minCtrPercent) {
      reasons.push("rollback_low_serp_ctr");
      return {
        slug: record.slug,
        from,
        to: KeywordPromotionStatus.NOINDEX,
        shouldUpdate: true,
        reasons,
      };
    }

    reasons.push("keep_indexed");
    return {
      slug: record.slug,
      from,
      to: KeywordPromotionStatus.INDEXED,
      shouldUpdate: false,
      reasons,
    };
  }

  // NOINDEX -> CANDIDATE
  if (from === KeywordPromotionStatus.NOINDEX) {
    if (!passesInternal) {
      reasons.push("stay_noindex");
      return {
        slug: record.slug,
        from,
        to: KeywordPromotionStatus.NOINDEX,
        shouldUpdate: false,
        reasons,
      };
    }

    reasons.push("promote_to_candidate");
    return {
      slug: record.slug,
      from,
      to: KeywordPromotionStatus.CANDIDATE,
      shouldUpdate: true,
      reasons,
    };
  }

  // CANDIDATE -> INDEXED (requires stability window)
  if (from === KeywordPromotionStatus.CANDIDATE) {
    if (!passesInternal) {
      reasons.push("candidate_dropped_below_thresholds");
      return {
        slug: record.slug,
        from,
        to: KeywordPromotionStatus.NOINDEX,
        shouldUpdate: true,
        reasons,
      };
    }

    const since = record.candidateSince;
    if (!since) {
      // Defensive: if missing, don't promote; reset candidate window
      reasons.push("candidate_since_missing");
      return {
        slug: record.slug,
        from,
        to: KeywordPromotionStatus.CANDIDATE,
        shouldUpdate: false,
        reasons,
      };
    }

    const ageDays = daysBetween(since, today);
    if (ageDays < AUTO_PROMOTION_CONFIG.stability.minDaysAsCandidate) {
      reasons.push("candidate_not_stable_yet");
      return {
        slug: record.slug,
        from,
        to: KeywordPromotionStatus.CANDIDATE,
        shouldUpdate: false,
        reasons,
      };
    }

    reasons.push("promote_to_indexed");
    return {
      slug: record.slug,
      from,
      to: KeywordPromotionStatus.INDEXED,
      shouldUpdate: true,
      reasons,
    };
  }

  // Fallback safety
  reasons.push("unknown_status_fallback");
  return {
    slug: record.slug,
    from,
    to: KeywordPromotionStatus.NOINDEX,
    shouldUpdate: from !== KeywordPromotionStatus.NOINDEX,
    reasons,
  };
}
