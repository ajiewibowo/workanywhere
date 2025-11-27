// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: pnpm tsx cli/fix-greenhouse-job-descriptions.ts
//
// This script fixes Greenhouse jobs with missing description_html by:
// - Finding all Greenhouse jobs where description_html is NULL/empty
// - Fetching full job content from Greenhouse API using slug + ats_job_id
// - Updating description_html in the DB
//
// Example log outputs:
//
// 🔧 Starting Greenhouse job description fixer...
// 📋 Found 150 jobs with missing descriptions
// 🔍 Processing batch 1 (150 jobs)...
//   ✅ [greenhouse] Filled description for jobId=xxx company=Stripe slug=stripe ats_job_id=123456
//   ⚠️ [greenhouse] No description content returned – jobId=yyy company=Datadog slug=datadog ats_job_id=789012
// 📊 Batch summary: processed=150, updated=145, skipped=5, errors=0
// ...
// ==============================================
// ✅ fix-greenhouse-job-descriptions summary
//    Total processed: 150
//    Total updated: 145
//    Total skipped (no content): 5
//    Total errors: 0
// ==============================================

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { fetchWithRetry } from "../lib/ats/fetchWithRetry";
import { getGreenhouseDescriptionHtml } from "../lib/ats/greenhouseClient";

interface JobCandidate {
  id: string;
  source_job_id: string | null;
  company_id: string | null;
  company_name: string | null;
  greenhouse_slug: string | null;
}

const BATCH_SIZE = 200;
const DELAY_BETWEEN_JOBS_MS = 500;

async function main() {
  console.log("🔧 Starting Greenhouse job description fixer...\n");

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

  // Statistics
  let totalProcessed = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;
  let totalErrors = 0;

  // Process in batches
  let batchNumber = 1;
  let hasMore = true;

  while (hasMore) {
    console.log(`\n🔍 Processing batch ${batchNumber}...`);

    // Query jobs that need healing
    // Join with ats_companies to get greenhouse_slug
    const { data: candidates, error: queryError } = await supabase
      .from("jobs")
      .select(`
        id,
        source_job_id,
        company_id,
        company:companies!jobs_company_id_fkey(
          id,
          name
        )
      `)
      .eq("source", "greenhouse")
      .or("description_html.is.null,description_html.eq.")
      .order("created_at", { ascending: true })
      .limit(BATCH_SIZE);

    if (queryError) {
      throw new Error(`Error querying jobs: ${queryError.message}`);
    }

    if (!candidates || candidates.length === 0) {
      console.log("✅ No more jobs to process.");
      hasMore = false;
      break;
    }

    console.log(`📋 Found ${candidates.length} jobs with missing descriptions in this batch`);

    // Get greenhouse_slug from ats_companies table
    // We need to join with ats_companies to get the slug
    const companyIds = candidates
      .map((c) => c.company_id)
      .filter((id): id is string => id !== null);

    let greenhouseSlugsMap: Map<string, string> = new Map();

    if (companyIds.length > 0) {
      // Query ats_companies to get slugs for these companies
      const { data: atsCompanies, error: atsError } = await supabase
        .from("ats_companies")
        .select("supabase_company_id, slug")
        .eq("ats_type", "greenhouse")
        .in("supabase_company_id", companyIds)
        .not("slug", "is", null);

      if (atsError) {
        console.warn(`  ⚠️ [greenhouse] Error querying ats_companies: ${atsError.message}`);
      } else if (atsCompanies) {
        for (const atsCompany of atsCompanies) {
          if (atsCompany.supabase_company_id && atsCompany.slug) {
            greenhouseSlugsMap.set(atsCompany.supabase_company_id, atsCompany.slug);
          }
        }
      }
    }

    // Process each candidate
    let batchProcessed = 0;
    let batchUpdated = 0;
    let batchSkipped = 0;
    let batchErrors = 0;

    for (const candidate of candidates) {
      try {
        batchProcessed++;
        totalProcessed++;

        const jobId = candidate.id;
        const sourceJobId = candidate.source_job_id;
        const companyId = candidate.company_id;
        const companyName = (candidate.company as any)?.name || "Unknown";
        const greenhouseSlug = companyId ? greenhouseSlugsMap.get(companyId) : null;

        // Skip if missing required fields
        if (!sourceJobId || !sourceJobId.trim()) {
          console.warn(
            `  ⚠️ [greenhouse] Skipping job with missing source_job_id – jobId=${jobId} company=${companyName}`
          );
          batchSkipped++;
          totalSkipped++;
          continue;
        }

        if (!greenhouseSlug || !greenhouseSlug.trim()) {
          console.warn(
            `  ⚠️ [greenhouse] Skipping job with missing greenhouse_slug – jobId=${jobId} company=${companyName}`
          );
          batchSkipped++;
          totalSkipped++;
          continue;
        }

        // Build job detail URL with content=true
        const jobUrl = `https://api.greenhouse.io/v1/boards/${greenhouseSlug}/jobs/${sourceJobId}?content=true`;

        // Fetch job content from Greenhouse API
        let apiJob: any;
        try {
          apiJob = await fetchWithRetry<any>(
            jobUrl,
            {
              headers: {
                "User-Agent": "Mozilla/5.0 (compatible; WorkAnywhere/1.0)",
              },
            },
            {
              source: "greenhouse",
              maxAttempts: 2,
            }
          );
        } catch (fetchError) {
          const errorMsg = fetchError instanceof Error ? fetchError.message : String(fetchError);
          console.error(
            `  ❌ [greenhouse] Failed to fetch job content – jobId=${jobId} company=${companyName} slug=${greenhouseSlug} source_job_id=${sourceJobId}: ${errorMsg}`
          );
          batchErrors++;
          totalErrors++;
          continue;
        }

        // Extract description HTML using helper
        const descriptionHtml = getGreenhouseDescriptionHtml(apiJob);

        if (!descriptionHtml || !descriptionHtml.trim()) {
          console.warn(
            `  ⚠️ [greenhouse] No description content returned – jobId=${jobId} company=${companyName} slug=${greenhouseSlug} source_job_id=${sourceJobId}`
          );
          batchSkipped++;
          totalSkipped++;
          continue;
        }

        // Update job in DB
        const { error: updateError } = await supabase
          .from("jobs")
          .update({ description_html: descriptionHtml })
          .eq("id", jobId);

        if (updateError) {
          throw new Error(`DB update failed: ${updateError.message}`);
        }

        console.log(
          `  ✅ [greenhouse] Filled description for jobId=${jobId} company=${companyName} slug=${greenhouseSlug} source_job_id=${sourceJobId}`
        );
        batchUpdated++;
        totalUpdated++;

        // Rate limiting: delay between jobs
        await new Promise((resolve) => setTimeout(resolve, DELAY_BETWEEN_JOBS_MS));
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        console.error(
          `  ❌ [greenhouse] Error processing job ${candidate.id}: ${errorMsg}`
        );
        batchErrors++;
        totalErrors++;
      }
    }

    // Batch summary
    console.log(
      `\n📊 Batch ${batchNumber} summary: processed=${batchProcessed}, updated=${batchUpdated}, skipped=${batchSkipped}, errors=${batchErrors}`
    );

    // Check if we should continue
    if (candidates.length < BATCH_SIZE) {
      hasMore = false;
    } else {
      batchNumber++;
    }
  }

  // Final summary
  console.log("\n" + "=".repeat(50));
  console.log("✅ fix-greenhouse-job-descriptions summary");
  console.log(`   Total processed: ${totalProcessed}`);
  console.log(`   Total updated: ${totalUpdated}`);
  console.log(`   Total skipped (no content): ${totalSkipped}`);
  console.log(`   Total errors: ${totalErrors}`);
  console.log("=".repeat(50));
}

main().catch((err) => {
  console.error("❌ fix-greenhouse-job-descriptions failed:", err);
  process.exit(1);
});

