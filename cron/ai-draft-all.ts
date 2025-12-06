/**
 * VPS Worker Script for AI Draft All (Rewrite Batch)
 *
 * This script runs the rewrite batch processing directly without calling the API.
 * It uses the same core logic as the API route.
 *
 * Usage:
 *   pnpm cron:ai-draft-all
 *   tsx cron/ai-draft-all.ts
 */

import { loadEnvConfig } from "@next/env";

// -------------------------------------------------------
// 1) Load environment variables BEFORE anything else
// -------------------------------------------------------
loadEnvConfig(process.cwd());

// DO NOT import Supabase / repos / runAiDraftBatch here.
// They must be imported *after* env is loaded,
// otherwise Supabase client will be created with undefined env.
// -------------------------------------------------------

async function main() {
  console.log("[Cron] AI Draft All — starting batch");

  // -------------------------------------------------------
  // 2) Dynamic import AFTER env is loaded
  // -------------------------------------------------------
  const { runAiDraftBatch } = await import(
    "../lib/programmatic/agent/v2/run-ai-draft-batch"
  );

  const limit = parseInt(process.env.AI_DRAFT_BATCH_LIMIT || "10", 10);

  const result = await runAiDraftBatch({
    mode: "rewrite",
    limit,
  });

  console.log("[Cron] AI Draft All — finished", {
    ok: result.ok,
    processed: result.processed,
    successful: result.successful,
    cost_usd: result.totals?.cost_usd,
    durationMs: result.durationMs,
  });

  if (!result.ok) {
    console.error("[Cron] AI Draft All — ERROR:", result.error);
    process.exit(1);
  }

  if (result.successful === 0 && result.processed > 0) {
    console.warn("[Cron] AI Draft All — WARNING: No successful rewrites");
  }
}

// -------------------------------------------------------
// 3) Global error handler
// -------------------------------------------------------
main().catch((err) => {
  console.error("[Cron] AI Draft All — Unhandled error:", err);
  process.exit(1);
});
