// Usage:
// 1. Set env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2. Run: npm run recalc:open-positions
//    or: npx tsx scripts/recalc-open-positions.ts
//
// This script recalculates open_positions_count in the companies table
// based on the current jobs table, using company_id foreign key.
// - Idempotent: safe to run multiple times
// - Resets all counts to 0 first, then updates based on actual job counts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

export async function runRecalcOpenPositions(): Promise<void> {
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

  console.log("⏳ Recalculating open_positions_count from jobs → companies...\n");

  // ==========================================
  // Fetch Jobs with company_id
  // ==========================================
  console.log("📋 Fetching jobs with company_id...");
  const { data: jobs, error: jobsError } = await supabase
    .from("jobs")
    .select("company_id")
    .not("company_id", "is", null);

  if (jobsError) {
    console.error("❌ Error fetching jobs:", jobsError.message);
    throw new Error(`Error fetching jobs: ${jobsError.message}`);
  }

  if (!jobs || jobs.length === 0) {
    console.log("📊 Jobs with company_id found: 0");
    console.log("\n📋 Resetting all company counts to 0...");
    
    // Fetch all company IDs first (required for WHERE clause)
    const { data: allCompanies, error: fetchCompaniesError } = await supabase
      .from("companies")
      .select("id");

    if (fetchCompaniesError) {
      console.error("❌ Error fetching companies:", fetchCompaniesError.message);
      throw new Error(`Error fetching companies: ${fetchCompaniesError.message}`);
    }

    if (allCompanies && allCompanies.length > 0) {
      // Reset all companies to 0 using a WHERE clause
      const companyIds = allCompanies.map(c => c.id);
      const { error: resetError } = await supabase
        .from("companies")
        .update({ open_positions_count: 0 })
        .in("id", companyIds);

      if (resetError) {
        console.error("❌ Error resetting counts:", resetError.message);
        throw new Error(`Error resetting counts: ${resetError.message}`);
      }

      console.log(`✅ All ${allCompanies.length} companies reset to 0`);
    }

    console.log("✨ Done recalculating open_positions_count.");
    console.log("   ✅ Updated: 0");
    console.log("   ❌ Failed: 0");
    return;
  }

  console.log(`📊 Jobs with company_id found: ${jobs.length}`);

  // ==========================================
  // Count jobs per company_id
  // ==========================================
  console.log("\n📋 Counting jobs per company...");
  const jobCountsMap = new Map<string, number>();

  for (const job of jobs) {
    if (!job.company_id || typeof job.company_id !== "string") {
      continue;
    }

    const currentCount = jobCountsMap.get(job.company_id) ?? 0;
    jobCountsMap.set(job.company_id, currentCount + 1);
  }

  console.log(`📊 Companies with at least one job: ${jobCountsMap.size}`);

  // ==========================================
  // Reset all companies to 0 first
  // ==========================================
  console.log("\n📋 Resetting all company counts to 0...");
  
  // Fetch all company IDs first (required for WHERE clause)
  const { data: allCompanies, error: fetchCompaniesError } = await supabase
    .from("companies")
    .select("id");

  if (fetchCompaniesError) {
    console.error("❌ Error fetching companies:", fetchCompaniesError.message);
    throw new Error(`Error fetching companies: ${fetchCompaniesError.message}`);
  }

  if (allCompanies && allCompanies.length > 0) {
    // Reset all companies to 0 using a WHERE clause
    const companyIds = allCompanies.map(c => c.id);
    const { error: resetError } = await supabase
      .from("companies")
      .update({ open_positions_count: 0 })
      .in("id", companyIds);

    if (resetError) {
      console.error("❌ Error resetting counts:", resetError.message);
      throw new Error(`Error resetting counts: ${resetError.message}`);
    }

    console.log(`✅ All ${allCompanies.length} companies reset to 0`);
  } else {
    console.log("✅ No companies found to reset");
  }

  // ==========================================
  // Update companies with actual counts
  // ==========================================
  console.log("\n📋 Updating companies with job counts...");

  let updatedCount = 0;
  let errorCount = 0;

  for (const [companyId, count] of jobCountsMap.entries()) {
    const { error: updateError } = await supabase
      .from("companies")
      .update({ open_positions_count: count })
      .eq("id", companyId);

    if (updateError) {
      errorCount++;
      console.warn(
        `⚠️ Failed updating company ${companyId}: ${updateError.message}`
      );
    } else {
      updatedCount++;
    }
  }

  // ==========================================
  // Summary
  // ==========================================
  console.log("\n✨ Done recalculating open_positions_count.");
  console.log(`   ✅ Updated: ${updatedCount}`);
  console.log(`   ❌ Failed: ${errorCount}`);
}

if (require.main === module) {
  runRecalcOpenPositions().catch((error) => {
    console.error("❌ Fatal error:", error);
    process.exit(1);
  });
}

