// lib/programmatic/agent/evaluator/index.ts

/**
 * Evaluator Index — Redirect orchestrator to Evaluator v2
 * Phase 24 — STEP 3
 *
 * NOTE:
 * - Orchestrator akan import evaluateRewrite()
 * - evaluateRewrite() akan memanggil evaluateRewriteV2()
 */

import { evaluateRewriteV2 } from "./evaluator-v2";

export async function evaluateRewrite(original: string, rewritten: string) {
  return evaluateRewriteV2(original, rewritten);
}

