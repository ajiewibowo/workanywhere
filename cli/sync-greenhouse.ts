// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run sync:greenhouse
//
// This script syncs jobs from Greenhouse ATS using the official Job Board API endpoint.
// It reads companies from the companies table where ats_provider = 'greenhouse' and ats_key is not null.

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { getSupabaseAdmin } from "../lib/supabase-client";
import { upsertJobsToSupabase } from "../lib/upsertJobsToSupabase";
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from "../lib/html";
import { cleanDescription } from "../lib/text";

interface GreenhouseJob {
  id: number;
  title: string;
  updated_at: string;
  location?: { name: string };
  absolute_url: string;
  content?: string;
}

interface GreenhouseResponse {
  jobs?: GreenhouseJob[];
  error?: string;
}

interface Company {
  id: string;
  name: string;
  slug: string;
  ats_key: string;
}

export async function runSyncGreenhouse(): Promise<void> {
  console.log("🚀 Starting Greenhouse ATS sync...\n");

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
  const supabase = getSupabaseAdmin();

  // Fetch companies with Greenhouse ATS configuration
  console.log("📋 Fetching companies with Greenhouse ATS configuration...");
  const { data: companies, error: fetchError } = await supabase
    .from("companies")
    .select("id, name, slug, ats_key")
    .eq("ats_provider", "greenhouse")
    .not("ats_key", "is", null);

  if (fetchError) {
    throw new Error(`Error fetching companies: ${fetchError.message}`);
  }

  if (!companies || companies.length === 0) {
    console.log("✅ No companies with Greenhouse ATS configuration found. Exiting.");
    return;
  }

  console.log(`📊 Found ${companies.length} company(ies) with Greenhouse ATS\n`);

  let totalInserted = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;

  // Process each company
  for (const company of companies as Company[]) {
    try {
      const atsKey = company.ats_key;
      const url = `https://api.greenhouse.io/v1/boards/${atsKey}/jobs?content=true`;

      // Fetch jobs from Greenhouse API
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        if (res.status === 404) {
          console.log(`  ⚠️  Company ${company.name} returned 404, skipping`);
          continue;
        }
        console.log(`  ⚠️  Company ${company.name} returned HTTP ${res.status}, skipping`);
        continue;
      }

      const json = (await res.json()) as GreenhouseResponse;

      // Skip if error response
      if (json.error) {
        console.log(`  ⚠️  API error for ${company.name}: ${json.error}, skipping`);
        continue;
      }

      if (!json.jobs || !Array.isArray(json.jobs)) {
        console.log(`  ⚠️  Invalid response format for ${company.name}, skipping`);
        continue;
      }

      const jobs = json.jobs;
      const count = jobs.length;
      console.log(`[ATS:Greenhouse] Syncing ${company.name} (${count} jobs)`);

      if (jobs.length === 0) {
        console.log(`  ✅ No jobs to process for ${company.name}`);
        continue;
      }

      // Normalize jobs
      const normalizedJobs = jobs
        .map((j) => {
          const rawContent = j.content || "";
          const decodedContent = decodeHtmlEntities(rawContent);
          const sanitizedHtml = decodedContent
            ? sanitizeJobHtml(decodedContent)
            : null;
          const descriptionText = sanitizedHtml
            ? cleanDescription(stripHtml(sanitizedHtml))
            : cleanDescription(j.content || "");

          // ✅ VALIDATOR: Skip job jika description kosong atau terlalu pendek
          const plainDesc = stripHtml(descriptionText || "").trim();
          if (!plainDesc || plainDesc.length < 30) {
            console.log(
              `[greenhouse] ⏭️  Skipping job ${j.id} (${j.title}) – empty or too short description (${plainDesc.length} chars)`
            );
            return null;
          }

          return {
            title: j.title,
            company_name: company.name,
            company_id: company.id,
            location: j.location?.name || "Remote",
            remote_policy: j.location?.name?.toLowerCase().includes("remote")
              ? "remote"
              : null,
            description_html: sanitizedHtml,
            description_text: descriptionText,
            source: "greenhouse",
            source_url: url,
            apply_url: j.absolute_url,
            posted_at: j.updated_at ? new Date(j.updated_at) : null,
            source_job_id: String(j.id),
          };
        })
        .filter((job) => job !== null); // Filter out null jobs

      // Upsert jobs
      const result = await upsertJobsToSupabase(normalizedJobs, supabase);

      console.log(`[ATS:Greenhouse] ✅ Inserted ${result.inserted} jobs`);

      totalInserted += result.inserted;
      totalUpdated += result.updated;
      totalSkipped += result.skipped;
    } catch (error) {
      console.error(
        `[ATS:Greenhouse] ⚠️  Company ${company.name} failed with error:`,
        error instanceof Error ? error.message : error
      );
      // Continue to next company
    }
  }

  // Summary
  console.log("\n" + "=".repeat(50));
  console.log("✨ Greenhouse ATS Sync Complete!");
  console.log(`   ✅ Inserted: ${totalInserted}`);
  console.log(`   🔄 Updated: ${totalUpdated}`);
  console.log(`   ⏭️  Skipped: ${totalSkipped}`);
  console.log("=".repeat(50));
}

if (require.main === module) {
  runSyncGreenhouse()
    .then(() => {
      console.log("\n✅ sync-greenhouse.ts finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("\n❌ sync-greenhouse.ts failed:", err);
      process.exit(1);
    });
}

