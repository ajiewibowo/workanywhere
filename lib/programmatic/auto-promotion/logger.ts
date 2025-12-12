// lib/programmatic/auto-promotion/logger.ts

import type { PromotionDecision } from "./types";

export function logPromotionDecision(decision: PromotionDecision) {
  const { slug, from, to, shouldUpdate, reasons } = decision;

  const message = [
    `[AUTO-PROMOTION]`,
    `slug=${slug}`,
    `from=${from}`,
    `to=${to}`,
    `update=${shouldUpdate}`,
    `reasons=${reasons.join(",")}`,
  ].join(" ");

  // Server-only logging
  console.log(message);
}
