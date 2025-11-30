// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run sync:ats
//
// This script syncs jobs directly from company ATS systems (Greenhouse, Lever, Workable)
// and optionally from Jobicy JSON API. It is idempotent and safe to run multiple times per day.
//
// CLI Flags:
//   --dry, --dry-run         : Dry run mode (no database writes)
//   --limit-companies=N      : Limit to N companies
//
// Examples:
//   npm run sync:ats --dry                       # Dry run (no DB writes)
//   npm run sync:ats --limit-companies=5         # Sync only first 5 companies
//   npm run sync:ats --dry --limit-companies=3   # Dry run with 3 companies
//
// ============================================================================
// DATABASE MIGRATION SQL - Run these in Supabase SQL editor first:
// ============================================================================
//
// See: supabase-ats-companies-migration.sql (creates ats_companies table)
// See: supabase-jobs-ats-migration.sql (adds source_job_id, source_posted_at, is_ats columns)
//
// ============================================================================

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { sendCronDiscordLog } from "../lib/discord/cronLog";
import { runAtsSyncCore } from "../lib/ats/syncCore";

// Mark aggregator jobs as duplicates when there's a matching ATS job
// Matching logic: same company_id + same title (case-insensitive) + same location (case-insensitive)
async function markAggregatorDuplicatesForAtsJobs(
  supabase: any
): Promise<{ marked: number; cleaned: number }> {
  // Fetch all ATS jobs
  const { data: atsJobs, error: atsError } = await (supabase.from("jobs") as any)
    .select("id, company_id, company, title, location")
    .eq("is_ats", true);

  if (atsError || !atsJobs || atsJobs.length === 0) {
    return { marked: 0, cleaned: 0 };
  }

  let marked = 0;

  // Step 1: Mark aggregator jobs as duplicates when matching ATS job exists
  for (const atsJob of atsJobs as Array<{ id: string; company_id: string | null; company: string; title: string; location: string | null }>) {
    // Build query to find matching aggregator jobs
    let matchQuery = (supabase.from("jobs") as any)
      .select("id")
      .eq("is_ats", false)
      .eq("is_duplicate_of_ats", false)
      .ilike("title", atsJob.title.trim());

    // Match by company_id if available, otherwise by company name
    if (atsJob.company_id) {
      matchQuery = matchQuery.eq("company_id", atsJob.company_id);
    } else if (atsJob.company) {
      matchQuery = matchQuery.ilike("company", atsJob.company.trim());
    }

    // Match location (handle nulls)
    if (atsJob.location) {
      matchQuery = matchQuery.ilike("location", atsJob.location.trim());
    } else {
      matchQuery = matchQuery.or("location.is.null,location.eq.");
    }

    const { data: matches, error: matchError } = await matchQuery;

    if (!matchError && matches && matches.length > 0) {
      const ids = (matches as Array<{ id: string }>).map(m => m.id);
      const { error: updateError } = await (supabase.from("jobs") as any)
        .update({ is_duplicate_of_ats: true })
        .in("id", ids);

      if (!updateError) {
        marked += ids.length;
      }
    }
  }

  // Step 2: Cleanup: reset duplicate flags for jobs that no longer have matching ATS jobs
  const { data: duplicateJobs, error: dupError } = await (supabase.from("jobs") as any)
    .select("id, company_id, company, title, location")
    .eq("is_duplicate_of_ats", true)
    .eq("is_ats", false);

  if (dupError || !duplicateJobs || duplicateJobs.length === 0) {
    return { marked, cleaned: 0 };
  }

  let cleaned = 0;
  for (const dupJob of duplicateJobs as Array<{ id: string; company_id: string | null; company: string; title: string; location: string | null }>) {
    // Check if matching ATS job still exists
    let checkQuery = (supabase.from("jobs") as any)
      .select("id")
      .eq("is_ats", true)
      .ilike("title", dupJob.title.trim());

    if (dupJob.company_id) {
      checkQuery = checkQuery.eq("company_id", dupJob.company_id);
    } else if (dupJob.company) {
      checkQuery = checkQuery.ilike("company", dupJob.company.trim());
    }

    if (dupJob.location) {
      checkQuery = checkQuery.ilike("location", dupJob.location.trim());
    } else {
      checkQuery = checkQuery.or("location.is.null,location.eq.");
    }

    const { data: matches } = await checkQuery;

    // If no matching ATS job found, reset the flag
    if (!matches || matches.length === 0) {
      const { error: updateError } = await (supabase.from("jobs") as any)
        .update({ is_duplicate_of_ats: false })
        .eq("id", dupJob.id);

      if (!updateError) {
        cleaned++;
      }
    }
  }

  return { marked, cleaned };
}

// Exported function to run deduplication as a standalone cron job
export async function runDeduplicateJobs(): Promise<void> {
  console.log("🧹 Running deduplication...");

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  try {
    const dedupResult = await markAggregatorDuplicatesForAtsJobs(supabase);
    console.log(`   ✅ Marked ${dedupResult.marked} aggregator jobs as duplicates`);
    console.log(`   🧹 Cleaned up ${dedupResult.cleaned} stale duplicate flags`);
    console.log("✅ Deduplication finished.");
  } catch (error) {
    console.error("❌ Error during deduplication:", error instanceof Error ? error.message : error);
    throw error;
  }
}

// Parse CLI arguments
function parseCliArgs(): { dryRun: boolean; limitCompanies?: number } {
  const args = process.argv.slice(2);
  let dryRun = false;
  let limitCompanies: number | undefined = undefined;

  for (const arg of args) {
    if (arg === "--dry" || arg === "--dry-run") {
      dryRun = true;
    } else if (arg.startsWith("--limit-companies=")) {
      const value = arg.split("=")[1];
      const parsed = parseInt(value, 10);
      if (!isNaN(parsed) && parsed > 0) {
        limitCompanies = parsed;
      }
    }
  }

  return { dryRun, limitCompanies };
}

// Main sync function (refactored to use shared core)
export async function runSyncAts(): Promise<void> {
  console.log("🚀 Starting ATS sync pipeline...\n");

  // Parse CLI arguments
  const { dryRun, limitCompanies } = parseCliArgs();

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Run core sync logic with CLI options
  const result = await runAtsSyncCore(supabase, {
    dryRun,
    limitCompanies,
  });

  // Summary
  console.log("--------------------------------------------------");
  console.log("📊 Provider Breakdown This Run:");
  console.log(JSON.stringify(result.providerStats, null, 2));
  console.log("--------------------------------------------------");

  console.log("\n" + "=".repeat(50));
  console.log("✨ ATS Sync Complete!");
  console.log(`   📊 Total fetched: ${result.totalFetched}`);
  console.log(`   ✅ Inserted: ${result.totalInserted}`);
  console.log(`   🔄 Updated: ${result.totalUpdated}`);
  console.log(`   ⏭️  Skipped: ${result.totalSkipped}`);
  console.log(`   📈 Total ATS jobs processed this run: ${result.totalProcessedThisRun} (MAX_TOTAL=${process.env.ATS_MAX_TOTAL_JOBS_PER_RUN ?? "1000"})`);
  if (result.duplicateKeyErrors > 0) {
    console.log(`   ⚠️  Duplicate key errors (non-fatal): ${result.duplicateKeyErrors}`);
  }
  if (result.invalidGreenhouseConfigs > 0) {
    console.log(`   ⚠️  Invalid Greenhouse configs skipped: ${result.invalidGreenhouseConfigs}`);
  }
  if (result.totalErrors > 0) {
    console.log(`   ❌ Row-level failures: ${result.totalErrors}`);
  }
  console.log("=".repeat(50));

  // Compute status based on failure ratio
  let status: "success" | "warning" | "error";
  const failureRatio = result.totalProcessedThisRun > 0 ? result.totalErrors / result.totalProcessedThisRun : 0;

  if (failureRatio > 0.2) {
    status = "error";
  } else if (result.totalErrors > 0) {
    status = "warning";
  } else {
    status = "success";
  }

  // Send Discord log
  await sendCronDiscordLog({
    job: "sync-ats",
    status,
    stats: {
      fetched: result.totalFetched,
      processed: result.totalProcessedThisRun,
      inserted: result.totalInserted,
      updated: result.totalUpdated,
      skipped: result.totalSkipped,
      failed: result.totalErrors,
      duplicateKeyErrors: result.duplicateKeyErrors > 0 ? result.duplicateKeyErrors : undefined,
      maxTotal: Number(process.env.ATS_MAX_TOTAL_JOBS_PER_RUN ?? "1000"),
    },
  });

  // Ping Google sitemap (production only)
  if (process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(
        "https://www.google.com/ping?sitemap=https://workanywhere.pro/sitemap.xml"
      );
      if (!res.ok) {
        console.error("Failed to ping Google sitemap:", res.status);
      } else {
        console.log("✅ Pinged Google sitemap after ATS sync");
      }
    } catch (err) {
      console.error("Error pinging Google sitemap:", err);
    }
  }
}

if (require.main === module) {
  runSyncAts()
    .then(() => {
      console.log("\n✅ sync-ats.ts finished");
      process.exit(0);
    })
    .catch(async (err) => {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error("\n❌ sync-ats.ts failed:", errorMsg);

      // Send Discord log for fatal error
      await sendCronDiscordLog({
        job: "sync-ats",
        status: "error",
        note: errorMsg,
      });

      process.exit(1);
    });
}
