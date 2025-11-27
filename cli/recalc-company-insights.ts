// scripts/recalc-company-insights.ts
// CLI script untuk recalc company insights (mirip dengan /api/cron/recalc-company-insights)
// Usage:
//   tsx scripts/recalc-company-insights.ts                    -> Process ALL companies in batches
//   tsx scripts/recalc-company-insights.ts --companyId=uuid   -> Process single company
//   tsx scripts/recalc-company-insights.ts --single-batch --limit=50 --offset=0  -> Single batch mode

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getSupabaseAdmin } from "@/lib/supabase-client";
import { recalcCompanyInsights } from "@/lib/companies/recalcCompanyInsights";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

/**
 * Parse CLI arguments
 */
function parseArgs(): {
  companyId: string | null;
  limit: number;
  offset: number;
  singleBatchMode: boolean;
} {
  const args = process.argv.slice(2);

  let companyId: string | null = null;
  let limit = 50;
  let offset = 0;
  let singleBatchMode = false;

  for (const arg of args) {
    if (arg.startsWith("--companyId=")) {
      const value = arg.split("=")[1];
      if (value) {
        companyId = value.trim();
      }
    } else if (arg.startsWith("--limit=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value >= 1 && value <= 500) {
        limit = value;
      }
    } else if (arg.startsWith("--offset=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value >= 0) {
        offset = value;
      }
    } else if (arg === "--single-batch") {
      singleBatchMode = true;
    }
  }

  // Check environment variable as well
  if (process.env.COMPANY_INSIGHTS_BATCH_MODE === "single-batch") {
    singleBatchMode = true;
  }

  return { companyId, limit, offset, singleBatchMode };
}

async function main() {
  const jobName = "recalc-company-insights";
  const startedAt = Date.now();

  // Parse CLI arguments
  const { companyId, limit, offset, singleBatchMode } = parseArgs();

  console.log(`[${jobName}] Starting company insights recalculation...`);

  try {
    const supabase = getSupabaseAdmin();

    // Single company mode
    if (companyId) {
      console.log(`[${jobName}] Mode: single (companyId=${companyId})`);

      const result = await recalcCompanyInsights(supabase, companyId);

      const durationMs = Date.now() - startedAt;

      // Print summary
      console.log(`\n[${jobName}] ──────────────────────────────────────`);
      console.log(`[${jobName}] ✅ Summary:`);
      console.log(`[${jobName}]   Company ID: ${companyId}`);
      console.log(`[${jobName}]   Status: ${result.ok ? "✅ Success" : "❌ Failed"}`);
      console.log(`[${jobName}]   Jobs examined: ${result.jobCount}`);
      if (result.insights) {
        console.log(`[${jobName}]   Hiring status: ${result.insights.hiring_status}`);
      }
      if (result.reason) {
        console.log(`[${jobName}]   Reason: ${result.reason}`);
      }
      console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
      console.log(`[${jobName}] ──────────────────────────────────────`);

      // Send Discord log
      const status: "success" | "warning" | "error" = result.ok ? "success" : "error";
      await sendCronDiscordLog({
        job: jobName,
        status,
        stats: {
          mode: "single",
          companyId,
          duration: `${(durationMs / 1000).toFixed(1)}s`,
          jobCount: result.jobCount,
          hiringStatus: result.insights?.hiring_status,
        },
        note: result.ok ? undefined : result.reason,
      });

      if (!result.ok) {
        console.error(`[${jobName}] ❌ Failed to recalc insights`);
        process.exit(1);
      }

      return;
    }

    // Batch mode - either single batch or full run
    if (singleBatchMode) {
      console.log(`[${jobName}] Mode: single-batch (limit=${limit}, offset=${offset})`);
      await processSingleBatch(supabase, jobName, limit, offset, startedAt);
    } else {
      console.log(`[${jobName}] Mode: full-run (processing all companies in batches of ${limit})`);
      await processAllCompaniesInBatches(supabase, jobName, limit, startedAt);
    }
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

/**
 * Process a single batch of companies
 */
async function processSingleBatch(
  supabase: any,
  jobName: string,
  limit: number,
  offset: number,
  startedAt: number
) {
  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select("id")
    .not("id", "is", null)
    .range(offset, offset + limit - 1);

  if (companiesError) {
    throw new Error(`Failed to fetch companies: ${companiesError.message}`);
  }

  if (!companies || companies.length === 0) {
    const durationMs = Date.now() - startedAt;
    console.log(`[${jobName}] ⚠️  No companies found`);

    await sendCronDiscordLog({
      job: jobName,
      status: "warning",
      stats: {
        mode: "single-batch",
        processed: 0,
        success: 0,
        failed: 0,
        duration: `${(durationMs / 1000).toFixed(1)}s`,
      },
      note: "No companies found",
    });

    return;
  }

  const { successCount, failedCount, totalJobsExamined } = await processCompaniesBatch(
    supabase,
    jobName,
    companies
  );

  const durationMs = Date.now() - startedAt;

  // Print summary
  console.log(`\n[${jobName}] ──────────────────────────────────────`);
  console.log(`[${jobName}] ✅ Summary:`);
  console.log(`[${jobName}]   Processed: ${companies.length}`);
  console.log(`[${jobName}]   Success: ${successCount}`);
  console.log(`[${jobName}]   Failed: ${failedCount}`);
  console.log(`[${jobName}]   Total jobs examined: ${totalJobsExamined}`);
  console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
  console.log(`[${jobName}] ──────────────────────────────────────`);

  // Send Discord log
  const status: "success" | "warning" | "error" = failedCount === 0 ? "success" : failedCount === companies.length ? "error" : "warning";
  await sendCronDiscordLog({
    job: jobName,
    status,
    stats: {
      mode: "single-batch",
      processed: companies.length,
      success: successCount,
      failed: failedCount,
      totalJobsExamined,
      duration: `${(durationMs / 1000).toFixed(1)}s`,
      offset,
      limit,
    },
    note: failedCount > 0 ? `${failedCount} companies failed to process` : undefined,
  });

  if (failedCount > 0) {
    console.error(`[${jobName}] ⚠️  ${failedCount} companies failed to process`);
    if (failedCount === companies.length) {
      process.exit(1);
    }
  }
}

/**
 * Process all companies in batches
 */
async function processAllCompaniesInBatches(
  supabase: any,
  jobName: string,
  batchSize: number,
  startedAt: number
) {
  let currentOffset = 0;
  let batchNumber = 1;
  let totalProcessed = 0;
  let totalSuccess = 0;
  let totalFailed = 0;
  let totalJobsExamined = 0;
  let hasMore = true;

  console.log(`[${jobName}] Starting full batch processing...`);
  console.log(`[${jobName}] Batch size: ${batchSize}\n`);

  while (hasMore) {
    console.log(`[${jobName}] ─── Batch #${batchNumber} (offset: ${currentOffset}) ───`);

    // Fetch companies for current batch
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id")
      .not("id", "is", null)
      .range(currentOffset, currentOffset + batchSize - 1);

    if (companiesError) {
      throw new Error(`Failed to fetch companies: ${companiesError.message}`);
    }

    // Check if we have more companies
    if (!companies || companies.length === 0) {
      console.log(`[${jobName}] No more companies found. Stopping.`);
      hasMore = false;
      break;
    }

    console.log(`[${jobName}] Processing ${companies.length} companies in batch #${batchNumber}...`);

    // Process this batch
    const { successCount, failedCount, totalJobsExamined: batchJobsExamined } =
      await processCompaniesBatch(supabase, jobName, companies);

    // Update totals
    totalProcessed += companies.length;
    totalSuccess += successCount;
    totalFailed += failedCount;
    totalJobsExamined += batchJobsExamined;

    console.log(`[${jobName}] Batch #${batchNumber} complete: ${successCount} success, ${failedCount} failed, ${batchJobsExamined} jobs examined`);

    // Check if we got fewer companies than the batch size (last batch)
    if (companies.length < batchSize) {
      console.log(`[${jobName}] Received ${companies.length} companies (less than batch size ${batchSize}). This was the last batch.`);
      hasMore = false;
    } else {
      currentOffset += batchSize;
      batchNumber++;
      console.log(); // Empty line for readability
    }
  }

  const durationMs = Date.now() - startedAt;

  // Print final summary
  console.log(`\n[${jobName}] ══════════════════════════════════════`);
  console.log(`[${jobName}] ✅ FULL RUN SUMMARY:`);
  console.log(`[${jobName}]   Total batches: ${batchNumber}`);
  console.log(`[${jobName}]   Total processed: ${totalProcessed}`);
  console.log(`[${jobName}]   Total success: ${totalSuccess}`);
  console.log(`[${jobName}]   Total failed: ${totalFailed}`);
  console.log(`[${jobName}]   Total jobs examined: ${totalJobsExamined}`);
  console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
  console.log(`[${jobName}] ══════════════════════════════════════`);

  // Send Discord log
  const status: "success" | "warning" | "error" = totalFailed === 0 ? "success" : totalFailed === totalProcessed ? "error" : "warning";
  await sendCronDiscordLog({
    job: jobName,
    status,
    stats: {
      mode: "full-run",
      batches: batchNumber,
      batchSize,
      processed: totalProcessed,
      success: totalSuccess,
      failed: totalFailed,
      totalJobsExamined,
      duration: `${(durationMs / 1000).toFixed(1)}s`,
    },
    note: totalFailed > 0 ? `${totalFailed} companies failed to process` : undefined,
  });

  if (totalFailed > 0) {
    console.error(`[${jobName}] ⚠️  ${totalFailed} companies failed to process`);
    if (totalFailed === totalProcessed) {
      process.exit(1);
    }
  }
}

/**
 * Process a batch of companies
 */
async function processCompaniesBatch(
  supabase: any,
  jobName: string,
  companies: Array<{ id: string }>
): Promise<{
  successCount: number;
  failedCount: number;
  totalJobsExamined: number;
}> {
  let successCount = 0;
  let failedCount = 0;
  let totalJobsExamined = 0;

  for (const company of companies) {
    const result = await recalcCompanyInsights(supabase, company.id);
    totalJobsExamined += result.jobCount;

    if (result.ok) {
      successCount++;
    } else {
      failedCount++;
    }
  }

  return { successCount, failedCount, totalJobsExamined };
}

main().catch((err) => {
  console.error("[recalc-company-insights] ❌ Unhandled error:", err);
  process.exit(1);
});

