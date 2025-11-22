// scripts/backfill-company-insights.ts
//
// Backfill company_insights table for companies that:
// - Have jobs in the jobs table
// - Don't have a row in company_insights yet
// - Have at least MIN_JOBS_FOR_BACKFILL jobs
//
// Usage:
//   npm run backfill:company-insights                 -> DRY RUN (log only)
//   DRY_RUN=false npm run backfill:company-insights   -> Real run (upsert to DB)

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient, SupabaseClient } from "@supabase/supabase-js";

// ==========================================
// Constants
// ==========================================
const MIN_JOBS_FOR_BACKFILL = 10;
const BATCH_SIZE = 100; // How many companies to fetch per batch from jobs
const UPSERT_BATCH_SIZE = 100; // How many rows to upsert per batch

// ==========================================
// Types
// ==========================================
type CompanyJobCount = {
  company_id: string;
  company_name: string | null;
  job_count: number;
};

// ==========================================
// Helper: Get Supabase Admin Client
// ==========================================
function getSupabaseClient(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(
      `Missing required environment variables: ${missing.join(", ")}`
    );
  }

  return createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });
}

// ==========================================
// Load all jobs with company_id and aggregate counts
// ==========================================
async function loadJobCounts(
  supabase: SupabaseClient,
  minJobs: number
): Promise<CompanyJobCount[]> {
  const jobName = "backfill-company-insights";
  console.log(`[${jobName}] Loading all jobs with company_id...`);

  const jobCounts = new Map<string, { name: string | null; count: number }>();

  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const { data: jobs, error } = await supabase
      .from("jobs")
      .select("company_id, companies(name)")
      .not("company_id", "is", null)
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) {
      throw new Error(`Failed to fetch jobs: ${error.message}`);
    }

    if (!jobs || jobs.length === 0) {
      hasMore = false;
      break;
    }

    // Aggregate counts
    for (const job of jobs) {
      const companyId = job.company_id;
      if (!companyId) continue;

      // Get company name from join
      const companyName =
        (job.companies as any)?.name || null;

      const existing = jobCounts.get(companyId);
      if (existing) {
        existing.count++;
      } else {
        jobCounts.set(companyId, { name: companyName, count: 1 });
      }
    }

    console.log(
      `[${jobName}]   Processed ${offset + jobs.length} jobs (batch size: ${jobs.length})`
    );

    if (jobs.length < BATCH_SIZE) {
      hasMore = false;
    } else {
      offset += BATCH_SIZE;
    }
  }

  console.log(`[${jobName}] Total unique companies with jobs: ${jobCounts.size}`);

  // Convert to array and filter by minJobs
  const results: CompanyJobCount[] = [];
  for (const [company_id, { name, count }] of jobCounts.entries()) {
    if (count >= minJobs) {
      results.push({
        company_id,
        company_name: name,
        job_count: count,
      });
    }
  }

  // Sort descending by job_count
  results.sort((a, b) => b.job_count - a.job_count);

  console.log(
    `[${jobName}] Companies with >= ${minJobs} jobs: ${results.length}`
  );

  return results;
}

// ==========================================
// Load existing company_insights (company_id set)
// ==========================================
async function loadExistingInsights(
  supabase: SupabaseClient
): Promise<Set<string>> {
  const jobName = "backfill-company-insights";
  console.log(`[${jobName}] Loading existing company_insights...`);

  const existingIds = new Set<string>();

  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const { data: insights, error } = await supabase
      .from("company_insights")
      .select("company_id")
      .range(offset, offset + BATCH_SIZE - 1);

    if (error) {
      throw new Error(`Failed to fetch company_insights: ${error.message}`);
    }

    if (!insights || insights.length === 0) {
      hasMore = false;
      break;
    }

    for (const insight of insights) {
      if (insight.company_id) {
        existingIds.add(insight.company_id);
      }
    }

    console.log(
      `[${jobName}]   Loaded ${offset + insights.length} existing insights (batch size: ${insights.length})`
    );

    if (insights.length < BATCH_SIZE) {
      hasMore = false;
    } else {
      offset += BATCH_SIZE;
    }
  }

  console.log(`[${jobName}] Total existing company_insights: ${existingIds.size}`);

  return existingIds;
}

// ==========================================
// Backfill company_insights
// ==========================================
async function backfillCompanyInsights(): Promise<void> {
  const jobName = "backfill-company-insights";
  const startedAt = Date.now();

  const DRY_RUN = process.env.DRY_RUN !== "false";

  console.log(`[${jobName}] ══════════════════════════════════════`);
  console.log(`[${jobName}] Starting backfill...`);
  console.log(`[${jobName}]   MIN_JOBS_FOR_BACKFILL: ${MIN_JOBS_FOR_BACKFILL}`);
  console.log(`[${jobName}]   DRY_RUN: ${DRY_RUN}`);
  console.log(`[${jobName}] ══════════════════════════════════════\n`);

  try {
    const supabase = getSupabaseClient();

    // Step 1: Load job counts
    const jobCounts = await loadJobCounts(supabase, MIN_JOBS_FOR_BACKFILL);

    // Step 2: Load existing insights
    const existingInsights = await loadExistingInsights(supabase);

    // Step 3: Filter candidates (companies without insights)
    const candidates = jobCounts.filter(
      (c) => !existingInsights.has(c.company_id)
    );

    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] Backfill candidates:`);
    console.log(`[${jobName}]   Total companies with >= ${MIN_JOBS_FOR_BACKFILL} jobs: ${jobCounts.length}`);
    console.log(`[${jobName}]   Existing insights: ${existingInsights.size}`);
    console.log(`[${jobName}]   Candidates (missing insights): ${candidates.length}`);
    console.log(`[${jobName}] ──────────────────────────────────────\n`);

    // Step 4: Preview top 10 candidates
    if (candidates.length > 0) {
      const preview = candidates.slice(0, 10);
      console.log(`[${jobName}] Top ${Math.min(10, candidates.length)} candidates:`);
      for (const c of preview) {
        const name = c.company_name || "(no name)";
        console.log(`[${jobName}]   - ${name} (${c.job_count} jobs)`);
      }

      if (candidates.length > 10) {
        console.log(`[${jobName}]   ... and ${candidates.length - 10} more`);
      }
      console.log();
    }

    // Step 5: DRY RUN check
    if (DRY_RUN) {
      const durationMs = Date.now() - startedAt;
      console.log(`[${jobName}] ══════════════════════════════════════`);
      console.log(`[${jobName}] DRY RUN mode - no changes made`);
      console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
      console.log(`[${jobName}] ══════════════════════════════════════`);
      console.log(
        `[${jobName}] To run for real, use: DRY_RUN=false npm run backfill:company-insights`
      );
      return;
    }

    // Step 6: Upsert in batches
    if (candidates.length === 0) {
      console.log(`[${jobName}] ✅ No candidates to backfill.`);
      return;
    }

    console.log(`[${jobName}] Starting upsert in batches of ${UPSERT_BATCH_SIZE}...`);

    let successCount = 0;
    let failedCount = 0;

    for (let i = 0; i < candidates.length; i += UPSERT_BATCH_SIZE) {
      const batch = candidates.slice(i, i + UPSERT_BATCH_SIZE);
      const batchNumber = Math.floor(i / UPSERT_BATCH_SIZE) + 1;

      console.log(
        `[${jobName}]   Batch #${batchNumber}: upserting ${batch.length} rows...`
      );

      // Build payload for batch upsert
      const payload = batch.map((c) => ({
        company_id: c.company_id,
        total_open_positions: c.job_count,
        updated_at: new Date().toISOString(),
      }));

      const { error } = await supabase
        .from("company_insights")
        .upsert(payload, {
          onConflict: "company_id",
        });

      if (error) {
        console.error(
          `[${jobName}]   ❌ Batch #${batchNumber} failed: ${error.message}`
        );
        failedCount += batch.length;
      } else {
        console.log(`[${jobName}]   ✅ Batch #${batchNumber} succeeded`);
        successCount += batch.length;
      }
    }

    const durationMs = Date.now() - startedAt;

    console.log(`\n[${jobName}] ══════════════════════════════════════`);
    console.log(`[${jobName}] ✅ BACKFILL SUMMARY:`);
    console.log(`[${jobName}]   Candidates: ${candidates.length}`);
    console.log(`[${jobName}]   Success: ${successCount}`);
    console.log(`[${jobName}]   Failed: ${failedCount}`);
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[${jobName}] ══════════════════════════════════════`);

    if (failedCount > 0) {
      console.error(
        `[${jobName}] ⚠️  ${failedCount} rows failed to upsert. Check logs above.`
      );
      process.exitCode = 1;
    }
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error(`[${jobName}] ❌ Fatal error:`, error);
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    process.exitCode = 1;
  }
}

// ==========================================
// Main
// ==========================================
if (require.main === module) {
  backfillCompanyInsights().catch((error) => {
    console.error("❌ Unhandled error:", error);
    process.exit(1);
  });
}
