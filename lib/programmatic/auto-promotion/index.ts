// lib/programmatic/auto-promotion/index.ts

export { KeywordPromotionStatus } from "./status";
export { AUTO_PROMOTION_CONFIG } from "./config";
export { evaluateKeywordPromotion } from "./evaluator";
export { handlePromotionDecision } from "./handler";
export { logPromotionDecision } from "./logger";
export type {
  CanonicalHealth,
  KeywordSignals,
  KeywordPromotionRecord,
  PromotionDecision,
} from "./types";
export type { PromotionAction, PromotionResult } from "./handler";
