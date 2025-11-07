// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npx tsx scripts/sync-remoteok-companies-from-jobs.ts
//    or via package.json: "sync:remoteok-companies": "tsx scripts/sync-remoteok-companies-from-jobs.ts"
//
// Idempotent: safe to run multiple times without creating duplicate companies

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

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

export async function runSyncRemoteokCompanies(): Promise<void> {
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

  // Query for unique company names from RemoteOK jobs with missing company_id
  const { data: companies, error } = await supabase
    .from("jobs")
    .select("company")
    .eq("source", "remoteok")
    .is("company_id", null)
    .not("company", "is", null)
    .order("company", { ascending: true });

  if (error) {
    console.error("❌ Error fetching jobs:", error.message);
    throw new Error(`Error fetching jobs: ${error.message}`);
  }

  if (!companies || companies.length === 0) {
    console.log("✅ No RemoteOK jobs with missing company_id found. Nothing to sync.");
    return;
  }

  // Get unique company names
  const uniqueCompanies = Array.from(
    new Set(companies.map((c) => c.company).filter(Boolean) as string[])
  );

  console.log(`📊 Found ${uniqueCompanies.length} unique RemoteOK companies to sync\n`);

  let newCompaniesCount = 0;
  let reusedCompaniesCount = 0;
  let totalJobsLinked = 0;

  // Process each company
  for (const companyName of uniqueCompanies) {
    if (!companyName) continue;

    try {
      const slugCandidate = slugify(companyName);

      // Check if company already exists (case-insensitive name match or slug match)
      const { data: existingCompany, error: lookupError } = await supabase
        .from("companies")
        .select("id, name, slug")
        .or(`name.ilike.${companyName},slug.eq.${slugCandidate}`)
        .limit(1);

      if (lookupError) {
        console.error(`❌ Error looking up company "${companyName}":`, lookupError.message);
        continue;
      }

      let companyId: string;

      if (existingCompany && existingCompany.length > 0) {
        // Reuse existing company
        companyId = existingCompany[0].id;
        console.log(`♻️  Reusing existing company row: ${companyName} (id: ${companyId})`);
        reusedCompaniesCount++;
      } else {
        // Create new company
        const { data: newCompany, error: insertError } = await supabase
          .from("companies")
          .insert({ name: companyName, slug: slugCandidate })
          .select("id")
          .single();

        if (insertError) {
          console.error(`❌ Error creating company "${companyName}":`, insertError.message);
          continue;
        }

        if (!newCompany) {
          console.error(`❌ Failed to create company "${companyName}"`);
          continue;
        }

        companyId = newCompany.id;
        console.log(`✅ Created new company row: ${companyName} (id: ${companyId})`);
        newCompaniesCount++;
      }

      // Update all jobs with this company name
      const { data: updatedJobs, error: updateError } = await supabase
        .from("jobs")
        .update({ company_id: companyId })
        .eq("source", "remoteok")
        .eq("company", companyName)
        .is("company_id", null)
        .select("id");

      if (updateError) {
        console.error(`❌ Error updating jobs for "${companyName}":`, updateError.message);
        continue;
      }

      const jobsLinked = updatedJobs?.length || 0;
      totalJobsLinked += jobsLinked;
      console.log(`🔗 Linked ${jobsLinked} RemoteOK job(s) to company "${companyName}"\n`);
    } catch (error) {
      console.error(
        `❌ Error processing company "${companyName}":`,
        error instanceof Error ? error.message : error
      );
      continue;
    }
  }

  // Print summary
  console.log("📊 Sync summary");
  console.log(`   • New companies created: ${newCompaniesCount}`);
  console.log(`   • Existing companies reused: ${reusedCompaniesCount}`);
  console.log(`   • RemoteOK jobs linked: ${totalJobsLinked}`);
  console.log("✅ Done syncing RemoteOK companies.");
}

if (require.main === module) {
  runSyncRemoteokCompanies().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

