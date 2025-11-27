// scripts/enrich.ts
// CLI script untuk enrich companies (mirip dengan /api/cron/enrich)
// Usage: tsx scripts/enrich.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { runEnrichCompanies } from "@/scripts/enrich-companies";
import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { runRecalcOpenPositions } from "@/scripts/recalc-open-positions";
import { runSyncNonAtsCompanies } from "@/scripts/sync-non-ats-companies-from-jobs";
import { runStepSafe, runPingSitemap, sendCronSummaryToDiscord, type StepResult } from "@/app/api/cron/_helpers";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

// /api/cron/enrich → company enrichment + logos + recalc + sitemap (no job enrichment)
async function runEnrichPipeline(): Promise<StepResult[]> {
  const steps = [
    ["sync-non-ats-companies", runSyncNonAtsCompanies], // Backfill companies from non-ATS jobs first
    ["enrich-companies", () => runEnrichCompanies().then(() => {})],
    ["enrich-company-domains", runEnrichCompanyDomains],
    ["sync-company-logos", runSyncCompanyLogos],
    ["recalc-open-positions", runRecalcOpenPositions],
    ["ping-sitemap", runPingSitemap],
  ] as const;

  const results: StepResult[] = [];
  for (const [name, fn] of steps) {
    const result = await runStepSafe(name, fn);
    results.push(result);
  }

  return results;
}

async function main() {
  const jobName = "enrich";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting enrichment pipeline...`);

  try {
    const results = await runEnrichPipeline();
    const allOk = results.every((r) => r.ok);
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
    await sendCronSummaryToDiscord("cron/enrich", results);

    // Send Discord log using sendCronDiscordLog helper
    const status: "success" | "warning" | "error" = allOk ? "success" : "warning";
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

    if (!allOk) {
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
  console.error("[enrich] ❌ Unhandled error:", err);
  process.exit(1);
});

