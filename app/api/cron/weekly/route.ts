import { NextResponse } from "next/server";
import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";
import { getSupabaseAdmin } from "@/lib/supabase-client";

export const runtime = "nodejs";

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
  const webhookUrl =
    process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn(
      "[discord] DISCORD_CRON_WEBHOOK_URL or DISCORD_WEBHOOK_URL not set. Skipping weekly summary."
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

  const body = {
    content: message,
  };

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error("[discord] Failed to send weekly summary", err);
    // Don't throw - fail gracefully
  }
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

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/weekly";
  const env = process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown";
  const startedAt = Date.now();

  await logCronToDiscord({
    route,
    status: "START",
    meta: {
      timestamp: new Date().toISOString(),
    },
  });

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

    // Send Discord summary regardless of success or partial failure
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

    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        durationMs,
        timestamp: new Date().toISOString(),
        allOk,
      },
    });

    return NextResponse.json({
      ok: allOk,
      route,
      env,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs,
      results,
    }, {
      status: allOk ? 200 : 207, // 207 Multi-Status: partial failure
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: {
        durationMs,
        timestamp: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      ok: false,
      route,
      env,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs,
      error: error?.message || "Unknown error",
    }, {
      status: 500,
    });
  }
}
