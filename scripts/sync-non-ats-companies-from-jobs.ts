// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npx tsx scripts/sync-non-ats-companies-from-jobs.ts
//    or via package.json: "sync:non-ats-companies": "tsx scripts/sync-non-ats-companies-from-jobs.ts"
//
// Idempotent: safe to run multiple times without creating duplicate companies
// Processes jobs where: company IS NOT NULL, company_id IS NULL, is_ats = false

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

const BATCH_SIZE = 100; // Process up to 100 companies per run

/**
 * Slugify helper function:
 * - lower-case
 * - remove accent
 * - replace non-alphanumeric with -
 * - trim - at start/end
 * - limit around 80 characters
 */
function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // Remove accents
    .replace(/[^a-z0-9]+/g, "-") // Replace non-alphanumeric with -
    .replace(/^-+|-+$/g, "") // Trim - at start/end
    .replace(/-{2,}/g, "-") // Replace multiple - with single -
    .substring(0, 80) // Limit to 80 characters
    .replace(/-+$/, ""); // Remove trailing - after substring
}

export async function runSyncNonAtsCompanies(): Promise<void> {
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

  console.log("🚀 Starting non-ATS company sync pipeline...\n");
  console.log(`📊 Batch size: ${BATCH_SIZE} companies per run\n`);

  // Query for distinct company names from non-ATS jobs with missing company_id
  // Group by company name and company_slug to get unique combinations
  const { data: jobRows, error } = await supabase
    .from("jobs")
    .select("company, company_slug")
    .eq("is_ats", false)
    .is("company_id", null)
    .not("company", "is", null)
    .order("company", { ascending: true })
    .limit(10000); // Fetch up to 10k jobs to get distinct companies

  if (error) {
    console.error("❌ Error fetching jobs:", error.message);
    throw new Error(`Error fetching jobs: ${error.message}`);
  }

  if (!jobRows || jobRows.length === 0) {
    console.log("✅ No non-ATS jobs with missing company_id found. Nothing to sync.");
    return;
  }

  // Get unique company entries (by name + slug combination)
  // Use a Map to deduplicate by company name (case-insensitive)
  const companyMap = new Map<string, { name: string; slug: string | null }>();
  
  for (const row of jobRows) {
    if (!row.company) continue;
    
    const normalizedName = row.company.trim().toLowerCase();
    if (!companyMap.has(normalizedName)) {
      companyMap.set(normalizedName, {
        name: row.company.trim(),
        slug: row.company_slug?.trim() || null,
      });
    } else {
      // If we have a slug in this row but not in the map entry, prefer the slug
      const existing = companyMap.get(normalizedName)!;
      if (!existing.slug && row.company_slug?.trim()) {
        existing.slug = row.company_slug.trim();
      }
    }
  }

  const uniqueCompanies = Array.from(companyMap.values()).slice(0, BATCH_SIZE);
  
  console.log(`📊 Found ${companyMap.size} unique non-ATS companies (processing first ${uniqueCompanies.length})\n`);

  let newCompaniesCount = 0;
  let reusedCompaniesCount = 0;
  let totalJobsLinked = 0;
  let errorCount = 0;

  // Process each company
  for (const companyEntry of uniqueCompanies) {
    const companyName = companyEntry.name;
    if (!companyName) continue;

    try {
      // Determine slug: prefer company_slug from jobs, else slugify company name
      const slugCandidate = companyEntry.slug || slugify(companyName);

      // Check if company already exists (case-insensitive name match or slug match)
      const { data: existingCompany, error: lookupError } = await supabase
        .from("companies")
        .select("id, name, slug")
        .or(`name.ilike.${companyName},slug.eq.${slugCandidate}`)
        .limit(1);

      if (lookupError) {
        console.error(`❌ Error looking up company "${companyName}":`, lookupError.message);
        errorCount++;
        continue;
      }

      let companyId: string;
      let finalSlug: string;

      if (existingCompany && existingCompany.length > 0) {
        // Reuse existing company
        companyId = existingCompany[0].id;
        finalSlug = existingCompany[0].slug;
        console.log(`♻️  Reusing existing company row: ${companyName} (id: ${companyId}, slug: ${finalSlug})`);
        reusedCompaniesCount++;
      } else {
        // Create new company
        const { data: newCompany, error: insertError } = await supabase
          .from("companies")
          .insert({ name: companyName, slug: slugCandidate })
          .select("id, slug")
          .single();

        if (insertError) {
          console.error(`❌ Error creating company "${companyName}":`, insertError.message);
          errorCount++;
          continue;
        }

        if (!newCompany) {
          console.error(`❌ Failed to create company "${companyName}"`);
          errorCount++;
          continue;
        }

        companyId = newCompany.id;
        finalSlug = newCompany.slug;
        console.log(`✅ Created new company row: ${companyName} (id: ${companyId}, slug: ${finalSlug})`);
        newCompaniesCount++;
      }

      // Update all jobs with this company name to set company_id
      // Also sync company_slug to match companies.slug
      const { data: updatedJobs, error: updateError } = await supabase
        .from("jobs")
        .update({ 
          company_id: companyId,
          company_slug: finalSlug, // Keep company_slug in sync
        })
        .eq("is_ats", false)
        .eq("company", companyName)
        .is("company_id", null)
        .select("id");

      if (updateError) {
        console.error(`❌ Error updating jobs for "${companyName}":`, updateError.message);
        errorCount++;
        continue;
      }

      const jobsLinked = updatedJobs?.length || 0;
      totalJobsLinked += jobsLinked;
      console.log(`🔗 Linked ${jobsLinked} job(s) to company "${companyName}"\n`);
    } catch (error) {
      console.error(
        `❌ Error processing company "${companyName}":`,
        error instanceof Error ? error.message : error
      );
      errorCount++;
      continue;
    }
  }

  // Print summary
  console.log("\n📊 Sync summary");
  console.log(`   • New companies created: ${newCompaniesCount}`);
  console.log(`   • Existing companies reused: ${reusedCompaniesCount}`);
  console.log(`   • Non-ATS jobs linked: ${totalJobsLinked}`);
  console.log(`   • Errors: ${errorCount}`);
  console.log(`✅ Done syncing non-ATS companies.`);
}

if (require.main === module) {
  runSyncNonAtsCompanies().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

