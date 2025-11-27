// scripts/weekly.ts
// CLI script untuk weekly cron (enrich company domains + sync logos + weekly summary)
// Usage: tsx scripts/weekly.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { runStepSafe, sendCronSummaryToDiscord, type StepResult } from "@/app/api/cron/_helpers";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";
import { getSupabaseAdmin } from "@/lib/supabase-client";
import { postDiscord } from "@/lib/discord";

async function sendWeeklySummaryToDiscord(
  startDate: Date,
  endDate: Date,
  metrics: {
    newJobsLast7Days: number;
    newCompaniesLast7Days: number;
    totalCompanies: number;
    totalActiveJobs: number;
    avgOpenPositionsPerCompany: number | null;
    runtimeSeconds: string;
  }
): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;

  if (!webhookUrl) {
    console.warn(
      "[discord] DISCORD_WEBHOOK_AI_ARTICLES not set. Skipping weekly summary."
    );
    return;
  }

  const startDateString = startDate.toISOString().slice(0, 10);
  const endDateString = endDate.toISOString().slice(0, 10);
  const weekRange = `${startDateString} → ${endDateString}`;

  const avgPositionsDisplay =
    metrics.avgOpenPositionsPerCompany != null
      ? metrics.avgOpenPositionsPerCompany.toFixed(2)
      : "–";

  const message = `🧾 Weekly Report (${weekRange})
• 🆕 Jobs added: ${metrics.newJobsLast7Days}
• 🏢 Companies added: ${metrics.newCompaniesLast7Days}
• 📈 Total companies: ${metrics.totalCompanies}
• 💼 Active jobs: ${metrics.totalActiveJobs}
• ⚖️ Avg open positions/company: ${avgPositionsDisplay}
• ⏱️ Runtime: ${metrics.runtimeSeconds}s`;

  await postDiscord(webhookUrl, message);
}

async function gatherWeeklyMetrics(
  startDate: Date,
  endDate: Date
): Promise<{
  newJobsLast7Days: number;
  newCompaniesLast7Days: number;
  totalCompanies: number;
  totalActiveJobs: number;
  avgOpenPositionsPerCompany: number | null;
}> {
  const supabase = getSupabaseAdmin();

  // Calculate cutoff for active jobs (90 days ago)
  const activeJobsCutoff = new Date();
  activeJobsCutoff.setDate(activeJobsCutoff.getDate() - 90);

  // A. New jobs added (last 7 days)
  let newJobsLast7Days = 0;
  try {
    const { count, error } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .gte("created_at", startDate.toISOString());
    if (!error && count != null) {
      newJobsLast7Days = count;
    }
  } catch (err) {
    console.error("[weekly-cron] Error counting new jobs:", err);
  }

  // B. New companies added (last 7 days)
  let newCompaniesLast7Days = 0;
  try {
    const { count, error } = await supabase
      .from("companies")
      .select("*", { count: "exact", head: true })
      .gte("created_at", startDate.toISOString());
    if (!error && count != null) {
      newCompaniesLast7Days = count;
    }
  } catch (err) {
    console.error("[weekly-cron] Error counting new companies:", err);
  }

  // C. Total companies (all time)
  let totalCompanies = 0;
  try {
    const { count, error } = await supabase
      .from("companies")
      .select("*", { count: "exact", head: true });
    if (!error && count != null) {
      totalCompanies = count;
    }
  } catch (err) {
    console.error("[weekly-cron] Error counting total companies:", err);
  }

  // D. Total active jobs (posted within last 90 days, excluding duplicates)
  let totalActiveJobs = 0;
  try {
    const { count, error } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .gte("posted_at", activeJobsCutoff.toISOString())
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");
    if (!error && count != null) {
      totalActiveJobs = count;
    }
  } catch (err) {
    console.error("[weekly-cron] Error counting active jobs:", err);
  }

  // E. Average open positions per company
  let avgOpenPositionsPerCompany: number | null = null;
  try {
    const { data, error } = await supabase
      .from("companies")
      .select("open_positions_count")
      .gt("open_positions_count", 0);
    if (!error && data && data.length > 0) {
      const sum = data.reduce(
        (acc, company) => acc + (company.open_positions_count || 0),
        0
      );
      avgOpenPositionsPerCompany = sum / data.length;
    }
  } catch (err) {
    console.error(
      "[weekly-cron] Error calculating avg open positions:",
      err
    );
  }

  return {
    newJobsLast7Days,
    newCompaniesLast7Days,
    totalCompanies,
    totalActiveJobs,
    avgOpenPositionsPerCompany,
  };
}

async function main() {
  const jobName = "weekly";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting weekly cron...`);

  try {
    const steps = [
      ["enrich-company-domains", runEnrichCompanyDomains],
      ["sync-company-logos", runSyncCompanyLogos],
    ] as const;

    const results: StepResult[] = [];
    for (const [name, fn] of steps) {
      const result = await runStepSafe(name, fn);
      results.push(result);
    }

    const allOk = results.every((r) => r.ok);
    const durationMs = Date.now() - startedAt;
    const runtimeSeconds = ((Date.now() - startedAt) / 1000).toFixed(2);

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
    await sendCronSummaryToDiscord("cron/weekly", results);

    // Gather and send weekly summary metrics
    try {
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - 7);

      const metrics = await gatherWeeklyMetrics(startDate, endDate);

      await sendWeeklySummaryToDiscord(startDate, endDate, {
        ...metrics,
        runtimeSeconds,
      });
    } catch (err) {
      console.error("[weekly-cron] Error gathering weekly metrics:", err);
      // Continue even if summary fails
    }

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
  console.error("[weekly] ❌ Unhandled error:", err);
  process.exit(1);
});

