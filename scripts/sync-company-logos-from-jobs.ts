// Usage:
// 1. Set env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2. Run: npx tsx scripts/sync-company-logos-from-jobs.ts
//    or via package.json: "sync:company-logos": "tsx scripts/sync-company-logos-from-jobs.ts"
//
// This script syncs logos from jobs → companies based on matching company names.
// - Idempotent: safe to run multiple times
// - Only updates companies that don't already have a logo_url
// - Skips jobs without logos or companies that can't be matched

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

interface Job {
  id: string;
  company: string | null;
  // Try common logo column names - adjust if your schema uses a different name
  company_logo?: string | null;
  logo?: string | null;
  company_logo_url?: string | null;
}

interface Company {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
}

/**
 * Normalizes a company name for matching by trimming whitespace
 * and converting to lowercase.
 * Returns null if the input is null, undefined, or empty after trimming.
 */
function normalizeName(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (trimmed === "") return null;
  return trimmed.toLowerCase();
}

/**
 * Check if a logo URL is from a trusted source
 * Rejects remotive.com URLs - let Logo Auto-Fixer handle those
 */
function isTrustedLogoSource(url: string | null | undefined): boolean {
  if (!url || typeof url !== "string") return false;
  const urlLower = url.toLowerCase().trim();
  // Reject remotive.com URLs
  if (urlLower.includes("remotive.com")) {
    return false;
  }
  return true;
}

export async function runSyncCompanyLogos(): Promise<void> {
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

  console.log("⏳ Syncing company logos from jobs → companies...\n");

  // ==========================================
  // Fetch Companies
  // ==========================================
  console.log("📋 Fetching companies...");
  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url");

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
  // Build normalized name map
  // ==========================================
  const normalizedNameToCompanyId = new Map<string, string>();
  for (const company of companies) {
    const normalizedName = normalizeName(company.name);
    if (normalizedName) {
      normalizedNameToCompanyId.set(normalizedName, company.id);
    }
  }

  // ==========================================
  // Fetch Jobs
  // ==========================================
  console.log("\n📋 Fetching jobs...");
  
  // Try to fetch jobs with common logo column names
  // Start with company_logo, fallback to logo, then company_logo_url
  let jobs: Job[] | null = null;
  let logoColumnName: string | null = null;
  const attemptedColumns: string[] = [];

  // Try company_logo first
  attemptedColumns.push("company_logo");
  const { data: jobsWithCompanyLogo, error: err1 } = await supabase
    .from("jobs")
    .select("id, company, company_logo");

  if (!err1 && jobsWithCompanyLogo) {
    jobs = jobsWithCompanyLogo as Job[];
    logoColumnName = "company_logo";
  } else {
    // Try logo
    attemptedColumns.push("logo");
    const { data: jobsWithLogo, error: err2 } = await supabase
      .from("jobs")
      .select("id, company, logo");

    if (!err2 && jobsWithLogo) {
      jobs = jobsWithLogo as Job[];
      logoColumnName = "logo";
    } else {
      // Try company_logo_url
      attemptedColumns.push("company_logo_url");
      const { data: jobsWithCompanyLogoUrl, error: err3 } = await supabase
        .from("jobs")
        .select("id, company, company_logo_url");

      if (!err3 && jobsWithCompanyLogoUrl) {
        jobs = jobsWithCompanyLogoUrl as Job[];
        logoColumnName = "company_logo_url";
      } else {
        // All attempts failed
        console.error("❌ Error: Could not find a logo column in the jobs table.");
        console.error(`   Attempted columns: ${attemptedColumns.join(", ")}`);
        console.error("\n💡 Solution:");
        console.error("   1. Run the migration: supabase-jobs-company-logo-migration.sql");
        console.error("   2. This will add the 'company_logo' column to your jobs table");
        console.error("   3. Then update your scrapers to populate company_logo when scraping jobs");
        console.error("   4. Finally, run this sync script again");
        throw new Error(`Could not find a logo column in the jobs table. Attempted columns: ${attemptedColumns.join(", ")}`);
      }
    }
  }

  if (!jobs || jobs.length === 0) {
    console.log("📊 Jobs fetched: 0");
    console.log("\n✅ Sync complete. No jobs found. Updated 0 companies.");
    return;
  }

  console.log(`📊 Jobs fetched: ${jobs.length}`);
  if (logoColumnName) {
    console.log(`📊 Using logo column: ${logoColumnName}`);
  }

  // ==========================================
  // Sync Logos
  // ==========================================
  console.log("\n📋 Syncing logos...");

  let jobsWithLogoCount = 0;
  let companiesUpdatedCount = 0;
  let companiesSkippedCount = 0;
  let jobsWithoutMatchCount = 0;
  let errorCount = 0;

  for (const job of jobs) {
    // Skip if job doesn't have a company name
    if (!job.company) {
      continue;
    }

    // Get logo URL from the appropriate column
    const logoUrl = logoColumnName === "company_logo"
      ? job.company_logo
      : logoColumnName === "logo"
      ? job.logo
      : logoColumnName === "company_logo_url"
      ? job.company_logo_url
      : null;

    // Skip if job doesn't have a logo URL
    if (!logoUrl || typeof logoUrl !== "string" || logoUrl.trim() === "") {
      continue;
    }

    // Skip remotive.com logo URLs - let Logo Auto-Fixer handle those
    if (!isTrustedLogoSource(logoUrl)) {
      continue;
    }

    jobsWithLogoCount++;

    // Normalize company name and lookup company
    const normalizedJobCompany = normalizeName(job.company);
    if (!normalizedJobCompany) {
      continue;
    }

    const companyId = normalizedNameToCompanyId.get(normalizedJobCompany);
    if (!companyId) {
      jobsWithoutMatchCount++;
      continue;
    }

    // Find the company record
    const company = companies.find((c) => c.id === companyId);
    if (!company) {
      continue;
    }

    // Skip if company already has a logo_url
    if (company.logo_url && company.logo_url.trim() !== "") {
      companiesSkippedCount++;
      continue;
    }

    // Update company with logo URL
    const { error: updateError } = await supabase
      .from("companies")
      .update({ logo_url: logoUrl.trim() })
      .eq("id", companyId);

    if (updateError) {
      errorCount++;
      console.warn(
        `⚠️ Failed updating company ${company.name} (${companyId}): ${updateError.message}`
      );
    } else {
      companiesUpdatedCount++;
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
  if (logoColumnName) {
    console.log(`   • Logo column used: ${logoColumnName}`);
  }
  console.log(`   • Jobs with logo: ${jobsWithLogoCount}`);
  console.log(`   • Jobs without matching company: ${jobsWithoutMatchCount}`);
  console.log(`   • Companies updated: ${companiesUpdatedCount}`);
  console.log(`   • Companies skipped (already had logo): ${companiesSkippedCount}`);
  if (errorCount > 0) {
    console.log(`   • Update errors: ${errorCount}`);
  }
  console.log(`   • Duration: ${duration}s`);
  console.log("─".repeat(50));
  console.log(`✅ Sync complete. Updated ${companiesUpdatedCount} companies.\n`);
}

if (require.main === module) {
  runSyncCompanyLogos().catch((error) => {
    console.error("❌ Fatal error:", error);
    process.exit(1);
  });
}

