// ============================================================================
// ⚠️  DEPRECATED: This script is deprecated and no longer used.
// ============================================================================
// Ashby ATS sync has been migrated to the unified ATS pipeline in sync-ats.ts.
// All Ashby companies should now be configured in the ats_companies table with
// ats_type = 'ashby' and will be processed automatically by sync-ats.ts.
//
// To sync Ashby jobs, use: npm run sync:ats
//
// This file is kept for reference only and should not be executed.
// ============================================================================
//
// Legacy usage (deprecated):
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run tsx scripts/sync-ashby.ts
//
// This script syncs jobs from Ashby ATS using the official API endpoint.
// It reads companies from the companies table where ats_provider = 'ashby' and ats_key is not null.

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { getSupabaseAdmin } from "../lib/supabase-client";
import { upsertJobsToSupabase } from "../lib/upsertJobsToSupabase";
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from "../lib/html";
import { cleanDescription } from "../lib/text";
import { logCronToDiscord } from "../lib/discord-logger";

interface AshbyJob {
  id: string;
  title: string;
  descriptionHtml?: string;
  descriptionPlain?: string;
  location?: { name: string };
  jobUrl: string;
  publishedAt: string;
}

interface AshbyResponse {
  jobs?: AshbyJob[];
  error?: string;
}

interface Company {
  id: string;
  name: string;
  ats_key: string;
}

export async function runSyncAshby(): Promise<void> {
  const route = "scripts/sync-ashby";
  const startedAt = Date.now();
  let totalInserted = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;

  await logCronToDiscord({ route, status: "START" });

  try {
    console.log("[ATS:Ashby] Starting Ashby ATS sync...\n");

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

    // Fetch companies with Ashby ATS configuration
    console.log("[ATS:Ashby] Fetching companies with Ashby ATS configuration...");
    const { data: companies, error: fetchError } = await supabase
      .from("companies")
      .select("id, name, ats_key")
      .eq("ats_provider", "ashby")
      .not("ats_key", "is", null);

    if (fetchError) {
      throw new Error(`Error fetching companies: ${fetchError.message}`);
    }

    if (!companies || companies.length === 0) {
      console.log("[ATS:Ashby] No companies with Ashby ATS configuration found. Exiting.");
      const durationMs = Date.now() - startedAt;
      await logCronToDiscord({
        route,
        status: "DONE",
        meta: {
          inserted: totalInserted,
          updated: totalUpdated,
          skipped: totalSkipped,
          durationMs,
          note: "No companies with Ashby ATS",
        },
      });
      return;
    }

    console.log(`[ATS:Ashby] Found ${companies.length} company(ies) with Ashby ATS\n`);

    // Process each company
    for (const company of companies as Company[]) {
      try {
        const atsKey = company.ats_key;
        const url = `https://api.ashbyhq.com/posting-api/job-board/${atsKey}?includeCompensation=true`;

        // Fetch jobs from Ashby API
        const res = await fetch(url, {
          headers: { Accept: "application/json" },
        });

        if (!res.ok) {
          if (res.status === 404) {
            console.log(`[ATS:Ashby] ${company.name}: returned 404, skipping`);
            continue;
          }
          throw new Error(`HTTP ${res.status}: ${res.statusText}`);
        }

        const json = (await res.json()) as AshbyResponse;

        // Skip if error response
        if (json.error) {
          console.log(`[ATS:Ashby] ${company.name}: API error - ${json.error}, skipping`);
          continue;
        }

        if (!json.jobs || !Array.isArray(json.jobs)) {
          console.log(`[ATS:Ashby] ${company.name}: invalid response format, skipping`);
          continue;
        }

        const jobs = json.jobs;
        const jobsCount = jobs.length;
        console.log(`[ATS:Ashby] Syncing ${company.name} (${jobsCount} jobs)`);

        if (jobs.length === 0) {
          console.log(`[ATS:Ashby] ${company.name}: no jobs to process`);
          continue;
        }

        // Normalize jobs
        const normalizedJobs = jobs
          .map((j) => {
            const rawContent = j.descriptionHtml || j.descriptionPlain || "";
            const decodedContent = decodeHtmlEntities(rawContent);
            const sanitizedHtml = decodedContent
              ? sanitizeJobHtml(decodedContent)
              : null;
            const descriptionText = sanitizedHtml
              ? cleanDescription(stripHtml(sanitizedHtml))
              : cleanDescription(j.descriptionPlain || "");

            // ✅ VALIDATOR: Skip job jika description kosong atau terlalu pendek
            const plainDesc = stripHtml(descriptionText || "").trim();
            if (!plainDesc || plainDesc.length < 30) {
              console.log(
                `[ashby] ⏭️  Skipping job ${j.id} (${j.title}) – empty or too short description (${plainDesc.length} chars)`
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
              source: "ashby",
              source_url: url,
              apply_url: j.jobUrl,
              posted_at: j.publishedAt ? new Date(j.publishedAt) : null,
              source_job_id: j.id,
              ats_key: company.ats_key, // Store company.ats_key in jobs.ats_key for Ashby jobs
            };
          })
          .filter((job) => job !== null); // Filter out null jobs

        // Upsert jobs
        const result = await upsertJobsToSupabase(normalizedJobs, supabase);

        totalInserted += result.inserted;
        totalUpdated += result.updated;
        totalSkipped += result.skipped;

        // Summary per company
        console.log(
          `[ATS:Ashby] ${company.name}: inserted=${result.inserted}, updated=${result.updated}, skipped=${result.skipped}`
        );
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`[ATS:Ashby] Error processing company ${company.name}:`, errorMessage);
        
        // Log error to Discord for this company
        await logCronToDiscord({
          route,
          status: "ERROR",
          errorMessage: `Company ${company.name}: ${errorMessage}`,
        });
        
        // Continue to next company
        continue;
      }
    }

    // Summary
    console.log("\n==================================================");
    console.log("✨ Ashby ATS Sync Complete!");
    console.log(`   ✅ Inserted: ${totalInserted}`);
    console.log(`   🔄 Updated: ${totalUpdated}`);
    console.log(`   ⏭️  Skipped: ${totalSkipped}`);
    console.log("==================================================");

    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        inserted: totalInserted,
        updated: totalUpdated,
        skipped: totalSkipped,
        durationMs,
      },
    });
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const errorMessage = err instanceof Error ? err.message : "Unknown error";
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage,
      meta: {
        inserted: totalInserted,
        updated: totalUpdated,
        skipped: totalSkipped,
        durationMs,
      },
    });
    throw err;
  }
}

if (require.main === module) {
  runSyncAshby()
    .then(() => {
      console.log("\n✅ sync-ashby.ts finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("\n❌ sync-ashby.ts failed:", err);
      process.exit(1);
    });
}

