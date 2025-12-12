// lib/programmatic/auto-promotion/types.ts

import { KeywordPromotionStatus } from "./status";

export type CanonicalHealth = {
  isHealthy: boolean;
  activeJobCount?: number;
  notes?: string;
};

export type KeywordSignals = {
  pageViews7d: number;
  avgTimeOnPageSeconds: number;
  jobClickCount: number;

  // Optional (v1 doesn't require these to promote)
  ctrToCanonicalPercent?: number;
  impressions7d?: number;
  serpCtrPercent?: number;
};

export type KeywordPromotionRecord = {
  slug: string;
  canonicalRole: string;
  keywordLabel?: string;

  status: KeywordPromotionStatus;

  // When we started being candidate (for stability checks)
  candidateSince?: string; // ISO date string (YYYY-MM-DD)
  lastEvaluatedAt?: string; // ISO datetime
};

export type PromotionDecision = {
  slug: string;
  from: KeywordPromotionStatus;
  to: KeywordPromotionStatus;
  shouldUpdate: boolean;

  reasons: string[]; // deterministic, for logs
};
