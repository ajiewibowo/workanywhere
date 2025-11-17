// scripts/recalc-company-insights.ts
// CLI script untuk recalc company insights (mirip dengan /api/cron/recalc-company-insights)
// Usage: tsx scripts/recalc-company-insights.ts [--companyId=uuid] [--limit=50] [--offset=0]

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
} {
  const args = process.argv.slice(2);

  let companyId: string | null = null;
  let limit = 50;
  let offset = 0;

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
    }
  }

  return { companyId, limit, offset };
}

async function main() {
  const jobName = "recalc-company-insights";
  const startedAt = Date.now();

  // Parse CLI arguments
  const { companyId, limit, offset } = parseArgs();

  console.log(`[${jobName}] Starting company insights recalculation...`);
  console.log(`[${jobName}] Mode: ${companyId ? `single (companyId=${companyId})` : `batch (limit=${limit}, offset=${offset})`}`);

  try {
    const supabase = getSupabaseAdmin();

    // Single company mode
    if (companyId) {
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

    // Batch mode: fetch companies with jobs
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
          mode: "batch",
          processed: 0,
          success: 0,
          failed: 0,
          duration: `${(durationMs / 1000).toFixed(1)}s`,
        },
        note: "No companies found",
      });

      return;
    }

    // Process each company
    const results: Array<{
      companyId: string;
      ok: boolean;
      jobCount: number;
      hiringStatus?: string;
      reason?: string;
    }> = [];

    let successCount = 0;
    let failedCount = 0;
    let totalJobsExamined = 0;

    console.log(`[${jobName}] Processing ${companies.length} companies...`);

    for (const company of companies) {
      const result = await recalcCompanyInsights(supabase, company.id);
      totalJobsExamined += result.jobCount;

      results.push({
        companyId: company.id,
        ok: result.ok,
        jobCount: result.jobCount,
        hiringStatus: result.insights?.hiring_status,
        reason: result.reason,
      });

      if (result.ok) {
        successCount++;
      } else {
        failedCount++;
      }
    }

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
        mode: "batch",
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
  console.error("[recalc-company-insights] ❌ Unhandled error:", err);
  process.exit(1);
});

