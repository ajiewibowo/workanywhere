// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run tsx scripts/sync-recruitee.ts
//
// This script syncs jobs from Recruitee ATS using their API endpoint.
// It reads companies from the companies table where ats_provider = 'recruitee' and ats_key is not null.

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { getSupabaseAdmin } from "../lib/supabase-client";
import { upsertJobsToSupabase } from "../lib/upsertJobsToSupabase";
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from "../lib/html";
import { cleanDescription } from "../lib/text";

interface RecruiteeOffer {
  id: number;
  title: string;
  description: string;
  city?: string;
  slug: string;
  published_at: string;
}

interface RecruiteeResponse {
  offers?: RecruiteeOffer[];
  error?: string;
}

interface Company {
  id: string;
  name: string;
  ats_key: string;
}

export async function runSyncRecruitee(): Promise<void> {
  console.log("🚀 Starting Recruitee ATS sync...\n");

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

  // Fetch companies with Recruitee ATS configuration
  console.log("📋 Fetching companies with Recruitee ATS configuration...");
  const { data: companies, error: fetchError } = await supabase
    .from("companies")
    .select("id, name, ats_key")
    .eq("ats_provider", "recruitee")
    .not("ats_key", "is", null);

  if (fetchError) {
    throw new Error(`Error fetching companies: ${fetchError.message}`);
  }

  if (!companies || companies.length === 0) {
    console.log("✅ No companies with Recruitee ATS configuration found. Exiting.");
    return;
  }

  console.log(`📊 Found ${companies.length} company(ies) with Recruitee ATS\n`);

  let totalInserted = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;

  // Process each company
  for (const company of companies as Company[]) {
    try {
      const atsKey = company.ats_key;
      const url = `https://${atsKey}.recruitee.com/api/offers/`;

      // Fetch jobs from Recruitee API
      const res = await fetch(url, {
        headers: { Accept: "application/json" },
      });

      if (!res.ok) {
        if (res.status === 404) {
          console.log(`  ⚠️  Company ${company.name} returned 404, skipping`);
          continue;
        }
        throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      }

      const json = (await res.json()) as RecruiteeResponse;

      // Skip if error response
      if (json.error) {
        console.log(`  ⚠️  API error for ${company.name}: ${json.error}, skipping`);
        continue;
      }

      if (!json.offers || !Array.isArray(json.offers)) {
        console.log(`  ⚠️  Invalid response format for ${company.name}, skipping`);
        continue;
      }

      const offers = json.offers;
      const count = offers.length;
      console.log(`[ATS:Recruitee] Syncing ${company.name} (${count} jobs)`);

      if (offers.length === 0) {
        console.log(`  ✅ No jobs to process for ${company.name}`);
        continue;
      }

      // Normalize jobs
      const normalizedJobs = offers.map((j) => {
        const rawContent = j.description || "";
        const decodedContent = decodeHtmlEntities(rawContent);
        const sanitizedHtml = decodedContent
          ? sanitizeJobHtml(decodedContent)
          : null;
        const descriptionText = sanitizedHtml
          ? cleanDescription(stripHtml(sanitizedHtml))
          : cleanDescription(j.description || "");

        return {
          title: j.title,
          company_name: company.name,
          company_id: company.id,
          location: j.city || "Remote",
          remote_policy: j.city?.toLowerCase().includes("remote")
            ? "remote"
            : null,
          description_html: sanitizedHtml,
          description_text: descriptionText,
          source: "recruitee",
          source_url: url,
          apply_url: `https://${atsKey}.recruitee.com/o/${j.slug}`,
          posted_at: j.published_at ? new Date(j.published_at) : null,
          source_job_id: String(j.id),
        };
      });

      // Upsert jobs
      const result = await upsertJobsToSupabase(normalizedJobs, supabase);

      console.log(`[ATS:Recruitee] ✅ Inserted ${result.inserted} jobs`);

      totalInserted += result.inserted;
      totalUpdated += result.updated;
      totalSkipped += result.skipped;
    } catch (error) {
      console.error(
        `❌ Error processing company ${company.name}:`,
        error instanceof Error ? error.message : error
      );
      // Continue to next company
    }
  }

  // Summary
  console.log("\n" + "=".repeat(50));
  console.log("✨ Recruitee ATS Sync Complete!");
  console.log(`   ✅ Inserted: ${totalInserted}`);
  console.log(`   🔄 Updated: ${totalUpdated}`);
  console.log(`   ⏭️  Skipped: ${totalSkipped}`);
  console.log("=".repeat(50));
}

if (require.main === module) {
  runSyncRecruitee()
    .then(() => {
      console.log("\n✅ sync-recruitee.ts finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("\n❌ sync-recruitee.ts failed:", err);
      process.exit(1);
    });
}

