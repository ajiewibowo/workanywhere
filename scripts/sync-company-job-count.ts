// Usage:
// 1. Set env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2. Run: npx tsx scripts/sync-company-job-count.ts
//    or via package.json: "sync:company-job-count": "tsx scripts/sync-company-job-count.ts"
//
// This script syncs the open_positions_count column in companies table
// by counting all jobs grouped by normalized company name.
// - Idempotent: safe to run multiple times
// - Only updates companies where the count actually changed

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

interface Job {
  id: string;
  company: string | null;
}

interface Company {
  id: string;
  name: string;
  open_positions_count: number | null;
}

/**
 * Normalizes a company name for matching by trimming whitespace
 * and converting to lowercase.
 */
function normalizeCompanyName(name: string): string {
  return name.trim().toLowerCase();
}

export async function runSyncCompanyJobCount(): Promise<void> {
  const startTime = Date.now();

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  // Initialize Supabase client with service role key
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  console.log("⏳ Syncing open_positions_count from jobs → companies...\n");

  // ==========================================
  // Fetch Companies
  // ==========================================
  console.log("📋 Fetching companies...");
  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select("id, name, open_positions_count");

  if (companiesError) {
    console.error("❌ Error fetching companies:", companiesError.message);
    throw new Error(`Error fetching companies: ${companiesError.message}`);
  }

  if (!companies || companies.length === 0) {
    console.log("📊 Companies fetched: 0");
    console.log("\n✅ Sync complete. No companies found. Updated 0 companies.");
    return;
  }

  console.log(`📊 Companies fetched: ${companies.length}`);

  // ==========================================
  // Fetch Jobs
  // ==========================================
  console.log("\n📋 Fetching jobs...");
  const { data: jobs, error: jobsError } = await supabase
    .from("jobs")
    .select("id, company");

  if (jobsError) {
    console.error("❌ Error fetching jobs:", jobsError.message);
    throw new Error(`Error fetching jobs: ${jobsError.message}`);
  }

  if (!jobs || jobs.length === 0) {
    console.log("📊 Jobs fetched: 0");
    console.log("📊 Matched jobs to companies: 0");
    console.log("📊 Companies with at least one job: 0");
    console.log("\n✅ Sync complete. No jobs found. Updated 0 companies.");
    return;
  }

  console.log(`📊 Jobs fetched: ${jobs.length}`);

  // ==========================================
  // Aggregate Counts
  // ==========================================
  console.log("\n📋 Aggregating job counts...");

  // Build map: normalizedName -> companyId
  const normalizedNameToCompanyId = new Map<string, string>();
  for (const company of companies) {
    const normalizedName = normalizeCompanyName(company.name);
    normalizedNameToCompanyId.set(normalizedName, company.id);
  }

  // Build counts: companyId -> jobCount
  const jobCountsMap = new Map<string, number>();
  let matchedJobsCount = 0;

  for (const job of jobs) {
    if (!job.company || typeof job.company !== "string") {
      continue;
    }

    const normalizedName = normalizeCompanyName(job.company);
    const companyId = normalizedNameToCompanyId.get(normalizedName);

    if (companyId) {
      matchedJobsCount++;
      const currentCount = jobCountsMap.get(companyId) ?? 0;
      jobCountsMap.set(companyId, currentCount + 1);
    }
  }

  console.log(`📊 Matched jobs to companies: ${matchedJobsCount}`);
  console.log(`📊 Companies with at least one job: ${jobCountsMap.size}`);

  // ==========================================
  // Update Companies
  // ==========================================
  console.log("\n📋 Updating companies...");

  let updatedCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  for (const company of companies) {
    const newCount = jobCountsMap.get(company.id) ?? 0;
    const currentCount = company.open_positions_count ?? 0;

    // Only update if the count changed
    if (newCount !== currentCount) {
      const { error: updateError } = await supabase
        .from("companies")
        .update({ open_positions_count: newCount })
        .eq("id", company.id);

      if (updateError) {
        errorCount++;
        console.warn(
          `⚠️ Failed updating company ${company.id}: ${updateError.message}`
        );
      } else {
        updatedCount++;
      }
    } else {
      skippedCount++;
    }
  }

  // ==========================================
  // Summary
  // ==========================================
  const duration = ((Date.now() - startTime) / 1000).toFixed(2);
  console.log("\n" + "─".repeat(50));
  console.log("📊 Summary:");
  console.log(`   • Companies fetched: ${companies.length}`);
  console.log(`   • Jobs fetched: ${jobs.length}`);
  console.log(`   • Matched jobs: ${matchedJobsCount}`);
  console.log(`   • Companies with jobs: ${jobCountsMap.size}`);
  console.log(`   • Companies updated: ${updatedCount}`);
  console.log(`   • Companies skipped: ${skippedCount}`);
  if (errorCount > 0) {
    console.log(`   • Update errors: ${errorCount}`);
  }
  console.log(`   • Duration: ${duration}s`);
  console.log("─".repeat(50));
  console.log(`✅ Sync complete. Updated ${updatedCount} companies.\n`);
}

if (require.main === module) {
  runSyncCompanyJobCount().catch((error) => {
    console.error("❌ Fatal error:", error);
    process.exit(1);
  });
}
