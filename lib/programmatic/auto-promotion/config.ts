// lib/programmatic/auto-promotion/config.ts

export const AUTO_PROMOTION_CONFIG = {
  // Internal engagement thresholds (7-day window)
  thresholds: {
    pageViews7d: 30,
    avgTimeOnPageSeconds: 40,
    jobClickCount: 1,
  },

  // Stability requirement before index
  stability: {
    minDaysAsCandidate: 7,
  },

  // Rollback rules (post-index)
  rollback: {
    minCtrPercent: 1,
  },
} as const;
