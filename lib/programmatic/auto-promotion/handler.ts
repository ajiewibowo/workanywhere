// lib/programmatic/auto-promotion/handler.ts

import { KeywordPromotionStatus } from "./status";
import type {
  KeywordPromotionRecord,
  PromotionDecision,
} from "./types";
import { logPromotionDecision } from "./logger";

export type PromotionAction =
  | { type: "NOOP" }
  | { type: "SET_NOINDEX" }
  | { type: "SET_INDEX" };

export type PromotionResult = {
  slug: string;
  action: PromotionAction;
  nextStatus: KeywordPromotionStatus;
};

export function handlePromotionDecision(
  decision: PromotionDecision,
  record: KeywordPromotionRecord
): PromotionResult {
  logPromotionDecision(decision);

  if (!decision.shouldUpdate) {
    return {
      slug: record.slug,
      action: { type: "NOOP" },
      nextStatus: record.status,
    };
  }

  if (decision.to === KeywordPromotionStatus.INDEXED) {
    return {
      slug: record.slug,
      action: { type: "SET_INDEX" },
      nextStatus: KeywordPromotionStatus.INDEXED,
    };
  }

  if (decision.to === KeywordPromotionStatus.NOINDEX) {
    return {
      slug: record.slug,
      action: { type: "SET_NOINDEX" },
      nextStatus: KeywordPromotionStatus.NOINDEX,
    };
  }

  // CANDIDATE state has no SEO side effect
  return {
    slug: record.slug,
    action: { type: "NOOP" },
    nextStatus: decision.to,
  };
}
