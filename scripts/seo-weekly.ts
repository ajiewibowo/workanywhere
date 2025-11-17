// scripts/seo-weekly.ts
// CLI script untuk SEO weekly checks and metrics
// Usage: tsx scripts/seo-weekly.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getSupabaseAdmin } from "@/lib/supabase-client";
import { subDays } from "date-fns";
import { runCanonicalCheck, runSeoHealthCheck } from "@/lib/seo-checks";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

function calculateJobPriority(postedAt: string | null, createdAt: string | null): number {
  const now = new Date();
  const postedDate = postedAt ? new Date(postedAt) : createdAt ? new Date(createdAt) : null;
  
  if (!postedDate) return 0.6;
  
  const daysSincePosted = Math.floor((now.getTime() - postedDate.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysSincePosted <= 3) return 1.0;
  if (daysSincePosted <= 7) return 0.9;
  if (daysSincePosted <= 30) return 0.8;
  return 0.6;
}

function calculateCompanyPriority(openPositionsCount: number | null): number {
  const count = openPositionsCount ?? 0;
  if (count >= 10) return 0.9;
  if (count >= 3) return 0.8;
  return 0.6;
}

async function main() {
  const jobName = "seo-weekly";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting SEO weekly checks...`);

  try {
    const supabase = getSupabaseAdmin();
    const now = new Date();
    const oneWeekAgo = subDays(now, 7);

    // Run SEO health checks
    const canonical = await runCanonicalCheck();
    const seo = await runSeoHealthCheck();

    // Collect SEO metrics
    // a) Jobs metrics
    const { count: totalJobs } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

    // Count jobs created/posted in last 7 days
    // Use posted_at primarily, but also check created_at for jobs without posted_at
    const { count: newJobsLast7dPosted } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .gte("posted_at", oneWeekAgo.toISOString());
    
    const { count: newJobsLast7dCreated } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .is("posted_at", null)
      .gte("created_at", oneWeekAgo.toISOString());
    
    const newJobsLast7d = (newJobsLast7dPosted ?? 0) + (newJobsLast7dCreated ?? 0);

    // Active jobs: jobs that are not expired (using same logic as getJobs - jobs within cutoff dates)
    const cutoffAggregator = subDays(now, 90);
    const cutoffAts = subDays(now, 180);
    const { count: activeJobs } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .or(
        [
          `is_ats.eq.true,source_posted_at.gte.${cutoffAts.toISOString()}`,
          `is_ats.eq.true,posted_at.gte.${cutoffAts.toISOString()}`,
          `is_ats.eq.false,source_posted_at.gte.${cutoffAggregator.toISOString()}`,
          `is_ats.eq.false,posted_at.gte.${cutoffAggregator.toISOString()}`,
        ].join(",")
      );

    // High priority job pages: jobs posted in last 7 days (priority >= 0.9)
    const { data: recentJobs } = await supabase
      .from("jobs")
      .select("posted_at, created_at")
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .gte("posted_at", oneWeekAgo.toISOString())
      .limit(10000);

    const highPriorityJobPages =
      recentJobs?.filter((job) => {
        const priority = calculateJobPriority(job.posted_at, job.created_at);
        return priority >= 0.9;
      }).length ?? 0;

    // b) Companies metrics
    const { count: totalCompanies } = await supabase
      .from("companies")
      .select("*", { count: "exact", head: true })
      .not("slug", "is", null)
      .neq("slug", "");

    const { count: hiringCompanies } = await supabase
      .from("companies")
      .select("*", { count: "exact", head: true })
      .not("slug", "is", null)
      .neq("slug", "")
      .gt("open_positions_count", 0);

    const { count: highHiringCompanies } = await supabase
      .from("companies")
      .select("*", { count: "exact", head: true })
      .not("slug", "is", null)
      .neq("slug", "")
      .gte("open_positions_count", 10);

    // High priority company pages: companies with open_positions_count >= 10
    const highPriorityCompanyPages = highHiringCompanies ?? 0;

    // c) Index reports
    const { data: indexReports } = await supabase
      .from("index_reports")
      .select("indexed, discovered, unknown, created_at")
      .order("created_at", { ascending: false })
      .limit(2);

    const latestIndexReport = indexReports?.[0] ?? null;
    const previousIndexReport = indexReports?.[1] ?? null;

    // Build digest
    const digest = {
      jobs: {
        total: totalJobs ?? 0,
        newLast7d: newJobsLast7d ?? 0,
        active: activeJobs ?? 0,
        highPriorityPages: highPriorityJobPages,
      },
      companies: {
        total: totalCompanies ?? 0,
        hiring: hiringCompanies ?? 0,
        highHiring: highHiringCompanies ?? 0,
        highPriorityPages: highPriorityCompanyPages,
      },
      index: latestIndexReport
        ? {
            indexed: latestIndexReport.indexed ?? 0,
            discovered: latestIndexReport.discovered ?? 0,
            unknown: latestIndexReport.unknown ?? 0,
            total:
              (latestIndexReport.indexed ?? 0) +
              (latestIndexReport.discovered ?? 0) +
              (latestIndexReport.unknown ?? 0),
            previousIndexed: previousIndexReport?.indexed ?? null,
            delta:
              previousIndexReport?.indexed != null
                ? (latestIndexReport.indexed ?? 0) - previousIndexReport.indexed
                : null,
          }
        : null,
    };

    const durationMs = Date.now() - startedAt;

    // Build combined Discord message with health checks and metrics
    const lines: string[] = [];

    // Health summary header
    lines.push("🧪 Weekly SEO Checks – WorkAnywhere.pro");
    lines.push("");

    // Canonical check results
    lines.push(`🔗 Canonical: ${canonical.success}/${canonical.total} OK`);

    // SEO Health check results
    lines.push(
      `📊 SEO Health: ${seo.ok}/${seo.total} OK | warnings: ${seo.warnings} | errors: ${seo.errors}`
    );

    // Show errors if any
    if (seo.errors > 0) {
      lines.push("");
      lines.push("❌ Errors detected on:");
      const errorDetails = seo.details
        .filter((d) => d.messages.some((m) => m.startsWith("ERROR")))
        .slice(0, 5);
      for (const detail of errorDetails) {
        lines.push(`- ${detail.url}`);
      }
    } else if (seo.warnings > 0) {
      // Show warnings if any (but no errors)
      lines.push("");
      lines.push("⚠️ Warnings on some URLs (top 5):");
      const warningDetails = seo.details
        .filter((d) => d.messages.length > 0)
        .slice(0, 5);
      for (const detail of warningDetails) {
        lines.push(`- ${detail.url}`);
      }
    } else {
      lines.push("");
      lines.push("✅ All good, no warnings or errors.");
    }

    // Metrics section (from digest)
    lines.push("");
    lines.push("📈 Metrics (last 7 days)");
    if (digest.jobs) {
      lines.push(
        `Jobs: total ${digest.jobs.total} | new: ${digest.jobs.newLast7d} | active: ${digest.jobs.active} | high-priority pages: ${digest.jobs.highPriorityPages}`
      );
    }
    if (digest.companies) {
      lines.push(
        `Companies: total ${digest.companies.total} | hiring: ${digest.companies.hiring} | high-hiring: ${digest.companies.highHiring} | high-priority pages: ${digest.companies.highPriorityPages}`
      );
    }
    if (digest.index) {
      const indexLine = `Index: ${digest.index.indexed} indexed, ${digest.index.discovered} discovered, ${digest.index.unknown} unknown (total ${digest.index.total})`;
      if (digest.index.delta !== null) {
        const deltaEmoji = digest.index.delta > 0 ? "📈" : digest.index.delta < 0 ? "📉" : "➖";
        lines.push(`${indexLine} | ${deltaEmoji} ${digest.index.delta > 0 ? "+" : ""}${digest.index.delta} vs previous`);
      } else {
        lines.push(indexLine);
      }
    }

    const message = lines.join("\n");

    // Print summary
    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    console.log(`[${jobName}]   Canonical: ${canonical.success}/${canonical.total} OK`);
    console.log(`[${jobName}]   SEO Health: ${seo.ok}/${seo.total} OK | warnings: ${seo.warnings} | errors: ${seo.errors}`);
    console.log(`[${jobName}]   Jobs: total ${digest.jobs.total} | new: ${digest.jobs.newLast7d} | active: ${digest.jobs.active}`);
    console.log(`[${jobName}]   Companies: total ${digest.companies.total} | hiring: ${digest.companies.hiring}`);
    if (digest.index) {
      console.log(`[${jobName}]   Index: ${digest.index.indexed} indexed, ${digest.index.discovered} discovered`);
    }
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[${jobName}] ──────────────────────────────────────`);

    // Send Discord log using sendCronDiscordLog helper
    const status: "success" | "warning" | "error" = seo.errors > 0 ? "error" : seo.warnings > 0 ? "warning" : "success";
    await sendCronDiscordLog({
      job: jobName,
      status,
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        canonical: `${canonical.success}/${canonical.total}`,
        seoHealth: `${seo.ok}/${seo.total}`,
        warnings: seo.warnings,
        errors: seo.errors,
        jobsTotal: digest.jobs.total,
        jobsNew: digest.jobs.newLast7d,
        companiesTotal: digest.companies.total,
        indexed: digest.index?.indexed ?? 0,
      },
      note: message,
    });

    if (seo.errors > 0) {
      console.error(`[${jobName}] ⚠️  SEO errors detected`);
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
  console.error("[seo-weekly] ❌ Unhandled error:", err);
  process.exit(1);
});

