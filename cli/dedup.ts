// scripts/dedup.ts
// CLI script untuk deduplicate jobs (mirip dengan /api/cron/dedup)
// Usage: tsx scripts/dedup.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { runDeduplicateJobs } from "@/scripts/sync-ats";
import { runStepSafe, sendCronSummaryToDiscord, type StepResult } from "@/app/api/cron/_helpers";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

async function main() {
  const jobName = "dedup";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting deduplication...`);

  try {
    const results: StepResult[] = [];

    const dedupResult = await runStepSafe("deduplicate-jobs", () => runDeduplicateJobs());
    results.push(dedupResult);

    const ok = results.every(r => r.ok);
    const durationMs = Date.now() - startedAt;

    // Print summary
    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    results.forEach(r => {
      const status = r.ok ? "✅" : "❌";
      const durationSeconds = (r.duration / 1000).toFixed(1);
      console.log(`[${jobName}]   ${r.name}: ${status} (${durationSeconds}s)`);
      if (r.error) {
        console.log(`[${jobName}]     Error: ${r.error}`);
      }
    });
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[${jobName}] ──────────────────────────────────────`);

    // Send Discord summary (using existing helper for consistency)
    await sendCronSummaryToDiscord("cron/dedup", results);

    // Send Discord log using sendCronDiscordLog helper
    const status: "success" | "warning" | "error" = ok ? "success" : "warning";
    await sendCronDiscordLog({
      job: jobName,
      status,
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        steps: results.length,
        success: results.filter(r => r.ok).length,
        failed: results.filter(r => !r.ok).length,
      },
    });

    if (!ok) {
      console.error(`[${jobName}] ⚠️  Some steps failed`);
      process.exit(1);
    }

    console.log(`[${jobName}] ✅ All steps completed successfully`);
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error(`[${jobName}] ❌ Error:`, error);

    // Send error to Discord
    await sendCronDiscordLog({
      job: jobName,
      status: "error",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[dedup] ❌ Unhandled error:", err);
  process.exit(1);
});

