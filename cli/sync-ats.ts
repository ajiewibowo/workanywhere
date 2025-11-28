// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run sync:ats
//
// This script syncs jobs directly from company ATS systems (Greenhouse, Lever, Workable)
// and optionally from Jobicy JSON API. It is idempotent and safe to run multiple times per day.
//
// ============================================================================
// DATABASE MIGRATION SQL - Run these in Supabase SQL editor first:
// ============================================================================
//
// See: supabase-ats-companies-migration.sql (creates ats_companies table)
// See: supabase-jobs-ats-migration.sql (adds source_job_id, source_posted_at, is_ats columns)
//
// ============================================================================

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { makeJobChecksum } from "../lib/hash";
import { sendCronDiscordLog } from "../lib/discord/cronLog";
import { inferJobCategoriesFromTitle } from "../lib/jobs/classifyCategory";
import { generateCompanySlug } from "../lib/generateCompanySlug";
import { buildJobSlug } from "../lib/slug";
import { fetchGreenhouseJobs } from "../lib/ats/greenhouseClient";
import { fetchLeverJobs } from "../lib/ats/leverClient";
import { fetchWorkableJobs } from "../lib/ats/workableClient";
import { fetchAshbyJobs } from "../lib/ats/ashbyClient";
import { fetchJobicyJobs } from "../lib/ats/jobicyClient";
import { limit } from "../lib/ats/limit";

type AtsType = "greenhouse" | "lever" | "workable" | "jobicy" | "ashby";

interface AtsCompany {
  id: string;
  company_name: string;
  slug: string;
  ats_type: AtsType;
  base_url: string;
  supabase_company_id: string | null;
  is_active: boolean;
}

interface NormalizedAtsJob {
  source: AtsType;
  source_job_id: string | null;
  source_url: string;
  title: string;
  company_name: string;
  location: string | null;
  remote_policy: string | null;
  description_html: string | null;
  description_text: string;
  posted_at: Date | null;
  employment_type: string | null;
}

// Helper: Sleep for rate limiting
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Helper: Check if Greenhouse baseUrl is invalid
function isInvalidGreenhouseBaseUrl(baseUrl: string | null | undefined): boolean {
  if (!baseUrl) return true;
  const trimmed = baseUrl.trim();
  if (!trimmed) return true;
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) return true;
  if (trimmed === "/jobs?content=true") return true;
  return false;
}

// Configuration from environment variables
const MAX_JOBS_PER_COMPANY = Number(process.env.ATS_MAX_JOBS_PER_COMPANY ?? "100");
const MAX_TOTAL_JOBS_PER_RUN = Number(process.env.ATS_MAX_TOTAL_JOBS_PER_RUN ?? "1000");

// Ensure a Supabase company exists for an ATS company, creating or linking as needed
async function ensureSupabaseCompanyForAtsCompany(
  atsCompany: AtsCompany,
  supabase: any
): Promise<{ id: string; name: string } | null> {
  // If supabase_company_id is already set, verify it exists
  if (atsCompany.supabase_company_id) {
    const { data: existingCompany } = await supabase
      .from("companies")
      .select("id, name")
      .eq("id", atsCompany.supabase_company_id)
      .single();

    if (existingCompany) {
      return existingCompany as { id: string; name: string };
    }

    // If it doesn't exist, log a warning and continue without updating
    // (The FK will be cleared on next successful match or can be cleaned up manually)
    console.warn(
      `⚠️  ATS company ${atsCompany.id} references non-existent company ${atsCompany.supabase_company_id}, skipping FK cleanup`
    );
  }

  // Try to find a company by case-insensitive name match
  const { data: matchedCompany } = await supabase
    .from("companies")
    .select("id, name")
    .ilike("name", atsCompany.company_name)
    .limit(1)
    .maybeSingle();

  if (matchedCompany) {
    // Update ats_companies with the matched company ID
    const companyId = (matchedCompany as { id: string; name: string }).id;
    const updatePayload: any = { supabase_company_id: companyId };
    await (supabase.from("ats_companies") as any)
      .update(updatePayload)
      .eq("id", atsCompany.id);

    return matchedCompany as { id: string; name: string };
  }

  // No match found, create a new company
  const companySlug = generateCompanySlug(atsCompany.company_name);
  const { data: newCompany, error: insertError } = await (supabase.from("companies") as any)
    .insert({
      name: atsCompany.company_name,
      slug: companySlug,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .select("id, name")
    .single();

  if (insertError || !newCompany) {
    console.error(
      `❌ Failed to create company for ${atsCompany.company_name}:`,
      insertError?.message || "Unknown error"
    );
    return null;
  }

  // Update ats_companies with the new company ID
  const companyId = (newCompany as { id: string; name: string }).id;
  const updatePayload: any = { supabase_company_id: companyId };
  await (supabase.from("ats_companies") as any)
    .update(updatePayload)
    .eq("id", atsCompany.id);

  return newCompany as { id: string; name: string };
}

// Resolve company_id from company name or use provided supabase_company_id
// DEPRECATED: Use ensureSupabaseCompanyForAtsCompany instead
async function resolveCompanyId(
  supabase: ReturnType<typeof createClient>,
  companyName: string,
  supabaseCompanyId: string | null
): Promise<string | null> {
  // If supabase_company_id is provided, use it directly
  if (supabaseCompanyId) {
    const { data } = await (supabase.from("companies") as any)
      .select("id")
      .eq("id", supabaseCompanyId)
      .single();

    if (data) return (data as { id: string }).id;
  }

  // Otherwise, try to match by exact name
  const { data } = await (supabase.from("companies") as any)
    .select("id")
    .eq("name", companyName)
    .limit(1)
    .single();

  return (data as { id: string } | null)?.id || null;
}

// Helper: Update last sync metadata for an ATS company
async function updateAtsCompanyLastSync(opts: {
  atsCompanyId: string;
  jobsProcessed: number;
  errorMessage?: string | null;
  supabase: any;
}): Promise<void> {
  const { atsCompanyId, jobsProcessed, errorMessage, supabase: supabaseClient } = opts;

  const { error } = await supabaseClient
    .from("ats_companies")
    .update({
      last_synced_at: new Date().toISOString(),
      last_sync_jobs_count: jobsProcessed,
      last_sync_error: errorMessage ?? null,
    })
    .eq("id", atsCompanyId);

  if (error) {
    console.error(
      `[ATS] Failed to update last sync meta for ats_company ${atsCompanyId}:`,
      error.message
    );
  }
}

// Mark aggregator jobs as duplicates when there's a matching ATS job
// Matching logic: same company_id + same title (case-insensitive) + same location (case-insensitive)
async function markAggregatorDuplicatesForAtsJobs(
  supabase: any
): Promise<{ marked: number; cleaned: number }> {
  // Fetch all ATS jobs
  const { data: atsJobs, error: atsError } = await (supabase.from("jobs") as any)
    .select("id, company_id, company, title, location")
    .eq("is_ats", true);

  if (atsError || !atsJobs || atsJobs.length === 0) {
    return { marked: 0, cleaned: 0 };
  }

  let marked = 0;

  // Step 1: Mark aggregator jobs as duplicates when matching ATS job exists
  for (const atsJob of atsJobs as Array<{ id: string; company_id: string | null; company: string; title: string; location: string | null }>) {
    // Build query to find matching aggregator jobs
    let matchQuery = (supabase.from("jobs") as any)
      .select("id")
      .eq("is_ats", false)
      .eq("is_duplicate_of_ats", false)
      .ilike("title", atsJob.title.trim());

    // Match by company_id if available, otherwise by company name
    if (atsJob.company_id) {
      matchQuery = matchQuery.eq("company_id", atsJob.company_id);
    } else if (atsJob.company) {
      matchQuery = matchQuery.ilike("company", atsJob.company.trim());
    }

    // Match location (handle nulls)
    if (atsJob.location) {
      matchQuery = matchQuery.ilike("location", atsJob.location.trim());
    } else {
      matchQuery = matchQuery.or("location.is.null,location.eq.");
    }

    const { data: matches, error: matchError } = await matchQuery;
    
    if (!matchError && matches && matches.length > 0) {
      const ids = (matches as Array<{ id: string }>).map(m => m.id);
      const { error: updateError } = await (supabase.from("jobs") as any)
        .update({ is_duplicate_of_ats: true })
        .in("id", ids);
      
      if (!updateError) {
        marked += ids.length;
      }
    }
  }

  // Step 2: Cleanup: reset duplicate flags for jobs that no longer have matching ATS jobs
  const { data: duplicateJobs, error: dupError } = await (supabase.from("jobs") as any)
    .select("id, company_id, company, title, location")
    .eq("is_duplicate_of_ats", true)
    .eq("is_ats", false);

  if (dupError || !duplicateJobs || duplicateJobs.length === 0) {
    return { marked, cleaned: 0 };
  }

  let cleaned = 0;
  for (const dupJob of duplicateJobs as Array<{ id: string; company_id: string | null; company: string; title: string; location: string | null }>) {
    // Check if matching ATS job still exists
    let checkQuery = (supabase.from("jobs") as any)
      .select("id")
      .eq("is_ats", true)
      .ilike("title", dupJob.title.trim());

    if (dupJob.company_id) {
      checkQuery = checkQuery.eq("company_id", dupJob.company_id);
    } else if (dupJob.company) {
      checkQuery = checkQuery.ilike("company", dupJob.company.trim());
    }

    if (dupJob.location) {
      checkQuery = checkQuery.ilike("location", dupJob.location.trim());
    } else {
      checkQuery = checkQuery.or("location.is.null,location.eq.");
    }

    const { data: matches } = await checkQuery;
    
    // If no matching ATS job found, reset the flag
    if (!matches || matches.length === 0) {
      const { error: updateError } = await (supabase.from("jobs") as any)
        .update({ is_duplicate_of_ats: false })
        .eq("id", dupJob.id);
      
      if (!updateError) {
        cleaned++;
      }
    }
  }

  return { marked, cleaned };
}

// Exported function to run deduplication as a standalone cron job
export async function runDeduplicateJobs(): Promise<void> {
  console.log("🧹 Running deduplication...");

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

  try {
    const dedupResult = await markAggregatorDuplicatesForAtsJobs(supabase);
    console.log(`   ✅ Marked ${dedupResult.marked} aggregator jobs as duplicates`);
    console.log(`   🧹 Cleaned up ${dedupResult.cleaned} stale duplicate flags`);
    console.log("✅ Deduplication finished.");
  } catch (error) {
    console.error("❌ Error during deduplication:", error instanceof Error ? error.message : error);
    throw error;
  }
}

// Main sync function
export async function runSyncAts(): Promise<void> {
  console.log("🚀 Starting ATS sync pipeline...\n");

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

  // Fetch active ATS configs
  console.log("📋 Fetching active ATS company configurations...");
  const { data: atsCompanies, error: fetchError } = await supabase
    .from("ats_companies")
    .select("*")
    .eq("is_active", true)
    .order("company_name", { ascending: true });

  if (fetchError) {
    throw new Error(`Error fetching ATS companies: ${fetchError.message}`);
  }

  if (!atsCompanies || atsCompanies.length === 0) {
    console.log("✅ No active ATS companies found. Exiting.");
    // Send Discord log for empty result
    await sendCronDiscordLog({
      job: "sync-ats",
      status: "success",
      stats: {
        fetched: 0,
        processed: 0,
        inserted: 0,
        updated: 0,
        skipped: 0,
      },
      note: "No active ATS companies found",
    });
    return;
  }

  console.log(`📊 Found ${atsCompanies.length} active ATS company(ies)\n`);

  // NOTE:
  // Prioritaskan Greenhouse yang valid (punya slug + base_url) di depan antrian
  // supaya tidak ketutup oleh 500+ Ashby companies.
  // Urutan: Greenhouse valid → Ashby → Others → Greenhouse invalid
  // Di dalam setiap grup, kita shuffle untuk rotasi yang fair.

  // Helper shuffle function
  const shuffle = <T>(array: T[]): T[] => [...array].sort(() => Math.random() - 0.5);

  // Partition companies by type and validity
  const greenhouseValid: AtsCompany[] = [];
  const greenhouseInvalid: AtsCompany[] = [];
  const ashby: AtsCompany[] = [];
  const others: AtsCompany[] = [];

  for (const company of atsCompanies) {
    if (company.ats_type === 'greenhouse') {
      // Check if Greenhouse company has valid slug and base_url
      if (
        company.slug &&
        company.slug.trim() !== '' &&
        company.base_url &&
        company.base_url.trim() !== '' &&
        !isInvalidGreenhouseBaseUrl(company.base_url)
      ) {
        greenhouseValid.push(company);
      } else {
        greenhouseInvalid.push(company);
      }
    } else if (company.ats_type === 'ashby') {
      ashby.push(company);
    } else {
      others.push(company);
    }
  }

  // Build prioritized order: Greenhouse valid first, then others
  const shuffledCompanies = [
    ...shuffle(greenhouseValid),
    ...shuffle(ashby),
    ...shuffle(others),
    ...shuffle(greenhouseInvalid),
  ];

  console.log(
    `🎲 Prioritized ATS company order:\n` +
    `   - Greenhouse valid: ${greenhouseValid.length}\n` +
    `   - Ashby: ${ashby.length}\n` +
    `   - Others: ${others.length}\n` +
    `   - Greenhouse invalid: ${greenhouseInvalid.length}\n` +
    `   Total: ${shuffledCompanies.length}\n`
  );

  // Provider stats tracking
  const providerStats = {
    ashby: { jobs: 0, companies: 0 },
    greenhouse: { jobs: 0, companies: 0 },
    jobicy: { jobs: 0, companies: 0 },
  };

  // Statistics
  let totalFetched = 0;
  let totalInserted = 0;
  let totalUpdated = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  let duplicateKeyErrors = 0; // Track duplicate key errors separately
  let totalProcessedThisRun = 0;
  let invalidGreenhouseConfigs = 0; // Track invalid Greenhouse configs

  // Process each ATS company
  for (const atsCompany of shuffledCompanies) {
    // Check global limit before processing company
    const remaining = MAX_TOTAL_JOBS_PER_RUN - totalProcessedThisRun;
    if (remaining <= 0) {
      console.log(
        `⏹️ Reached global ATS limit (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}), skipping remaining companies in this run.`
      );
      break;
    }
    
    let inserted = 0;
    let updated = 0;
    let skipped = 0;
    let errorMessage: string | null = null;

    try {
      console.log(
        `\n🏢 Processing: ${atsCompany.company_name} (${atsCompany.ats_type})`
      );

      // Guard: Skip Greenhouse companies with invalid baseUrl or missing slug
      if (atsCompany.ats_type === "greenhouse") {
        if (!atsCompany.slug || atsCompany.slug.trim() === "") {
          console.error(
            `  ⚠️ [greenhouse] Skipping company with missing slug – company=${atsCompany.company_name} baseUrl=${atsCompany.base_url}`
          );
          invalidGreenhouseConfigs++;
          totalErrors++; // Count as error for tracking
          continue;
        }
        if (isInvalidGreenhouseBaseUrl(atsCompany.base_url)) {
          console.error(
            `  ⚠️ [greenhouse] Skipping company with invalid baseUrl – company=${atsCompany.company_name} (slug=${atsCompany.slug}) baseUrl=${atsCompany.base_url}`
          );
          invalidGreenhouseConfigs++;
          totalErrors++; // Count as error for tracking
          continue;
        }
      }

      // Fetch jobs based on ATS type using new client modules
      console.log(`  📡 Fetching jobs from ${atsCompany.ats_type}...`);
      let normalizedJobs: NormalizedAtsJob[] = [];

      try {
        let fetchedJobs: any[] = [];

        switch (atsCompany.ats_type) {
          case "greenhouse":
            fetchedJobs = await fetchGreenhouseJobs(atsCompany.base_url);
            break;
          case "lever":
            fetchedJobs = await fetchLeverJobs(atsCompany.base_url);
            break;
          case "workable":
            fetchedJobs = await fetchWorkableJobs(atsCompany.base_url);
            break;
          case "ashby":
            fetchedJobs = await fetchAshbyJobs(atsCompany.base_url);
            break;
          case "jobicy":
            // Jobicy is handled globally, skip per-company processing
            console.log("  ⏭️  Skipping Jobicy (handled globally)");
            continue;
          default:
            console.warn(`  ⚠️  Unknown ATS type: ${atsCompany.ats_type}`);
            continue;
        }

        // Map to NormalizedAtsJob with source and company_name
        normalizedJobs = fetchedJobs
          .map((job) => {
            // ✅ VALIDATOR: Skip job jika description kosong atau terlalu pendek
            const plainDesc = (job.description_text || "").trim();
            if (!plainDesc || plainDesc.length < 30) {
              console.log(
                `[${atsCompany.ats_type}] ⏭️  Skipping job ${job.source_job_id || "unknown"} (${job.title}) – empty or too short description (${plainDesc.length} chars)`
              );
              return null;
            }

            return {
              ...job,
              source: atsCompany.ats_type,
              company_name: atsCompany.company_name,
            };
          })
          .filter((job) => job !== null); // Filter out null jobs

        console.log(`  📊 Fetched ${normalizedJobs.length} jobs (after description validation)`);
      } catch (fetchError) {
        // Log fetch error and continue to next company
        errorMessage = fetchError instanceof Error ? fetchError.message : "Unknown fetch error";
        console.error(
          `  ❌ [${atsCompany.ats_type}] Error fetching jobs for company=${atsCompany.company_name} (slug=${atsCompany.slug}): ${errorMessage}`
        );
        totalErrors++;

        await updateAtsCompanyLastSync({
          atsCompanyId: atsCompany.id,
          jobsProcessed: 0,
          errorMessage,
          supabase,
        });
        continue;
      }

      if (normalizedJobs.length === 0) {
        console.log("  ✅ No jobs to process");
        const processedThisCompany = inserted + updated + skipped;
        await updateAtsCompanyLastSync({
          atsCompanyId: atsCompany.id,
          jobsProcessed: processedThisCompany,
          errorMessage: null,
          supabase,
        });
        continue;
      }

      // Apply both per-company and global limit
      const allowedForCompany = Math.min(
        MAX_JOBS_PER_COMPANY,
        remaining,
        normalizedJobs.length
      );

      const jobsToProcess = normalizedJobs.slice(0, allowedForCompany);
      console.log(
        `📊 ${atsCompany.company_name}: fetched ${normalizedJobs.length} jobs, processing ${jobsToProcess.length} this run (MAX_PER_COMPANY=${MAX_JOBS_PER_COMPANY}, MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}, remaining=${remaining})`
      );

      totalFetched += normalizedJobs.length;

      // Ensure company exists and get company record
      const supabaseCompany = await ensureSupabaseCompanyForAtsCompany(
        atsCompany,
        supabase
      );

      if (!supabaseCompany) {
        console.error(
          `  ❌ Failed to ensure company for ${atsCompany.company_name}, skipping jobs`
        );
        errorMessage = `Failed to ensure company for ${atsCompany.company_name}`;
        const processedThisCompany = inserted + updated + skipped;
        await updateAtsCompanyLastSync({
          atsCompanyId: atsCompany.id,
          jobsProcessed: processedThisCompany,
          errorMessage,
          supabase,
        });
        continue;
      }

      const companyId = supabaseCompany.id;

      // For Ashby jobs, fetch company.ats_key to store in jobs.ats_key
      let companyAtsKey: string | null = null;
      if (atsCompany.ats_type === "ashby") {
        const { data: companyData } = await supabase
          .from("companies")
          .select("ats_key")
          .eq("id", companyId)
          .single();
        companyAtsKey = companyData?.ats_key || null;
      }

      // Upsert jobs
      for (const job of jobsToProcess) {
        try {
          // Generate slug and checksum
          const slug = buildJobSlug({
            title: job.title,
            company: job.company_name,
            location: job.location,
          });

          if (!slug) {
            console.warn(`  ⚠️  Skipping job (empty slug): ${job.title}`);
            skipped++;
            continue;
          }

          const checksum = makeJobChecksum({
            title: job.title,
            company: job.company_name,
            applyUrl: job.source_url,
          });

          const companySlug = generateCompanySlug(job.company_name);

          // Infer categories from job title
          const rawTitle = job.title || "";

          const inferredCategories = inferJobCategoriesFromTitle(rawTitle);
          const categories =
            inferredCategories.length > 0 ? inferredCategories : null;

          // Log category inference
          console.log("[ATS] inferred categories:", rawTitle, "=>", categories);

          // Build job payload
          const jobPayload: any = {
            title: job.title,
            company: job.company_name,
            company_id: companyId,
            location: job.location || "Remote",
            remote_type: job.remote_policy || null,
            employment_type: job.employment_type || null,
            salary: null,
            source: job.source,
            source_url: atsCompany.base_url,
            apply_url: job.source_url,
            posted_at: job.posted_at?.toISOString() || new Date().toISOString(),
            source_posted_at: job.posted_at?.toISOString() || null,
            scraped_at: new Date().toISOString(),
            checksum,
            updated_at: new Date().toISOString(),
            slug,
            description: job.description_text,
            description_html: job.description_html || null,
            company_slug: companySlug,
            is_ats: true,
            categories,
          };

          // Add source_job_id if available
          if (job.source_job_id) {
            jobPayload.source_job_id = job.source_job_id;
          }

          // Add ats_key for Ashby jobs (store company.ats_key in jobs.ats_key)
          if (atsCompany.ats_type === "ashby" && companyAtsKey) {
            jobPayload.ats_key = companyAtsKey;
          }

          // Check for existing job by (source, source_job_id) if available
          let existingJobId: string | null = null;
          if (job.source_job_id) {
            const { data: existing } = await supabase
              .from("jobs")
              .select("id")
              .eq("source", job.source)
              .eq("source_job_id", job.source_job_id)
              .maybeSingle();

            if (existing) {
              existingJobId = existing.id;
            }
          }

          // If not found by source_job_id, check by checksum
          if (!existingJobId) {
            const { data: existingByChecksum } = await supabase
              .from("jobs")
              .select("id")
              .eq("checksum", checksum)
              .maybeSingle();

            if (existingByChecksum) {
              existingJobId = existingByChecksum.id;
            }
          }

          if (existingJobId) {
            // Update existing job
            const { error: updateError } = await supabase
              .from("jobs")
              .update({
                ...jobPayload,
                updated_at: new Date().toISOString(),
              })
              .eq("id", existingJobId);

            if (updateError) {
              throw updateError;
            }
            updated++;
          } else {
            // Insert new job
            const { error: insertError } = await supabase
              .from("jobs")
              .insert({
                ...jobPayload,
                created_at: new Date().toISOString(),
              });

            if (insertError) {
              // If conflict (shouldn't happen with our checks, but handle gracefully)
              if (insertError.code === "23505") {
                duplicateKeyErrors++;
                skipped++;
              } else {
                throw insertError;
              }
            } else {
              inserted++;
            }
          }

          // Rate limiting: small delay between jobs
          await sleep(200);
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          const errorCode = (error as any)?.code;
          
          // Check if this is a duplicate key error (23505)
          if (errorCode === "23505" || errorMessage.includes("duplicate key") || errorMessage.includes("23505")) {
            duplicateKeyErrors++;
            skipped++; // Count as skipped since it's non-fatal
            console.warn(
              `  ⚠️  Duplicate key error for job "${job.title}": ${errorMessage}`
            );
          } else {
            console.error(
              `  ❌ Error processing job "${job.title}":`,
              errorMessage
            );
            totalErrors++;
          }
        }
      }

      // Log per-company results with format matching legacy sync-ashby.ts for Ashby
      if (atsCompany.ats_type === "ashby") {
        console.log(`[ATS:${atsCompany.ats_type}] ${atsCompany.company_name} — inserted=${inserted} updated=${updated} skipped=${skipped}`);
      } else {
        console.log(`  ✅ Processed: ${inserted} inserted, ${updated} updated, ${skipped} skipped`);
      }

      totalInserted += inserted;
      totalUpdated += updated;
      totalSkipped += skipped;
      totalProcessedThisRun += jobsToProcess.length;

      // Update last sync metadata
      const processedThisCompany = inserted + updated + skipped;

      // Track provider stats
      if (providerStats[atsCompany.ats_type as keyof typeof providerStats]) {
        providerStats[atsCompany.ats_type as keyof typeof providerStats].jobs += processedThisCompany;
        providerStats[atsCompany.ats_type as keyof typeof providerStats].companies += 1;
      }

      await updateAtsCompanyLastSync({
        atsCompanyId: atsCompany.id,
        jobsProcessed: processedThisCompany,
        errorMessage: null,
        supabase,
      });

      // Rate limiting: delay between companies
      await sleep(500);
    } catch (error) {
      console.error(
        `❌ [${atsCompany.ats_type}] Error processing ATS company ${atsCompany.company_name} (slug=${atsCompany.slug}):`,
        error instanceof Error ? error.message : error
      );
      errorMessage = error instanceof Error ? error.message : "Unknown error during ATS sync";
      totalErrors++;
      
      // Update last sync metadata with error
      const processedThisCompany = inserted + updated + skipped;
      await updateAtsCompanyLastSync({
        atsCompanyId: atsCompany.id,
        jobsProcessed: processedThisCompany,
        errorMessage,
        supabase,
      });
      // Continue to next company
    }
  }

  // Handle Jobicy globally (if configured)
  const jobicyConfig = atsCompanies.find((c) => c.ats_type === "jobicy");
  if (jobicyConfig) {
    // Check global limit before processing Jobicy
    const remaining = MAX_TOTAL_JOBS_PER_RUN - totalProcessedThisRun;
    if (remaining <= 0) {
      console.log(
        `⏹️ Reached global ATS limit (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}), skipping Jobicy in this run.`
      );
    } else {
      try {
        console.log(`\n🌐 Processing Jobicy (global source)...`);
        const fetchedJobicyJobs = await fetchJobicyJobs(jobicyConfig.base_url);

        // Map to NormalizedAtsJob (Jobicy already includes company_name)
        // ✅ VALIDATOR: Filter jobs dengan description kosong atau terlalu pendek
        const jobicyJobs = fetchedJobicyJobs
          .filter((job) => {
            const plainDesc = (job.description_text || "").trim();
            if (!plainDesc || plainDesc.length < 30) {
              console.log(
                `[jobicy] ⏭️  Skipping job ${job.source_job_id || "unknown"} (${job.title}) – empty or too short description (${plainDesc.length} chars)`
              );
              return false;
            }
            return true;
          })
          .map((job) => ({
            ...job,
            source: "jobicy" as const,
          }));

        console.log(`  📊 Fetched ${jobicyJobs.length} jobs (after description validation)`);

        if (jobicyJobs.length > 0) {
          totalFetched += jobicyJobs.length;

          // Apply global limit to Jobicy jobs
          const allowedForJobicy = Math.min(remaining, jobicyJobs.length);
          const jobicyJobsToProcess = jobicyJobs.slice(0, allowedForJobicy);
          
          console.log(
            `📊 Jobicy: fetched ${jobicyJobs.length} jobs, processing ${jobicyJobsToProcess.length} this run (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN}, remaining=${remaining})`
          );

          let inserted = 0;
          let updated = 0;
          let skipped = 0;

          for (const job of jobicyJobsToProcess) {
            try {
              const slug = buildJobSlug({
                title: job.title,
                company: job.company_name,
                location: job.location,
              });

              if (!slug) {
                skipped++;
                continue;
              }

              const checksum = makeJobChecksum({
                title: job.title,
                company: job.company_name,
                applyUrl: job.source_url,
              });

              const companySlug = generateCompanySlug(job.company_name);

              // For Jobicy, we need to find or create company by name
              // First try to find existing company
              const { data: existingCompany } = await supabase
                .from("companies")
                .select("id, name")
                .ilike("name", job.company_name)
                .limit(1)
                .maybeSingle();

              let companyId: string | null = null;
              if (existingCompany) {
                companyId = existingCompany.id;
              } else {
                // Create new company if not found
                const { data: newCompany, error: insertError } = await supabase
                  .from("companies")
                  .insert({
                    name: job.company_name,
                    slug: companySlug,
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  })
                  .select("id, name")
                  .single();

                if (!insertError && newCompany) {
                  companyId = newCompany.id;
                }
              }

              const jobPayload: any = {
                title: job.title,
                company: job.company_name,
                company_id: companyId,
                location: job.location || "Remote",
                remote_type: job.remote_policy || null,
                employment_type: job.employment_type || null,
                salary: null,
                source: "jobicy",
                source_url: jobicyConfig.base_url,
                apply_url: job.source_url,
                posted_at: job.posted_at?.toISOString() || new Date().toISOString(),
                source_posted_at: job.posted_at?.toISOString() || null,
                scraped_at: new Date().toISOString(),
                checksum,
                updated_at: new Date().toISOString(),
                slug,
                description: job.description_text,
                description_html: job.description_html || null,
                company_slug: companySlug,
                is_ats: true,
                source_job_id: job.source_job_id,
              };

              // Check for existing job by (source, source_job_id)
              let existingJobId: string | null = null;
              const { data: existing } = await supabase
                .from("jobs")
                .select("id")
                .eq("source", "jobicy")
                .eq("source_job_id", job.source_job_id)
                .maybeSingle();

              if (existing) {
                existingJobId = existing.id;
              }

              // If not found by source_job_id, check by checksum
              if (!existingJobId) {
                const { data: existingByChecksum } = await supabase
                  .from("jobs")
                  .select("id")
                  .eq("checksum", checksum)
                  .maybeSingle();

                if (existingByChecksum) {
                  existingJobId = existingByChecksum.id;
                }
              }

              if (existingJobId) {
                const { error: updateError } = await supabase
                  .from("jobs")
                  .update({
                    ...jobPayload,
                    updated_at: new Date().toISOString(),
                  })
                  .eq("id", existingJobId);

                if (updateError) throw updateError;
                updated++;
              } else {
                const { error: insertError } = await supabase
                  .from("jobs")
                  .insert({
                    ...jobPayload,
                    created_at: new Date().toISOString(),
                  });

                if (insertError) {
                  if (insertError.code === "23505") {
                    duplicateKeyErrors++;
                    skipped++;
                  } else {
                    throw insertError;
                  }
                } else {
                  inserted++;
                }
              }

              await sleep(200);
            } catch (error) {
              const errorMessage = error instanceof Error ? error.message : String(error);
              const errorCode = (error as any)?.code;
              
              // Check if this is a duplicate key error (23505)
              if (errorCode === "23505" || errorMessage.includes("duplicate key") || errorMessage.includes("23505")) {
                duplicateKeyErrors++;
                skipped++; // Count as skipped since it's non-fatal
                console.warn(
                  `  ⚠️  Duplicate key error for Jobicy job "${job.title}": ${errorMessage}`
                );
              } else {
                console.error(
                  `  ❌ Error processing Jobicy job "${job.title}":`,
                  errorMessage
                );
                totalErrors++;
              }
            }
          }

        console.log(`  ✅ Processed: ${inserted} inserted, ${updated} updated, ${skipped} skipped`);
        totalInserted += inserted;
        totalUpdated += updated;
        totalSkipped += skipped;
        totalProcessedThisRun += jobicyJobsToProcess.length;
      }
    } catch (error) {
      console.error(`❌ Error processing Jobicy:`, error instanceof Error ? error.message : error);
      totalErrors++;
    }
    }
  }

  // Summary
  console.log("--------------------------------------------------");
  console.log("📊 Provider Breakdown This Run:");
  console.log(JSON.stringify(providerStats, null, 2));
  console.log("--------------------------------------------------");

  console.log("\n" + "=".repeat(50));
  console.log("✨ ATS Sync Complete!");
  console.log(`   📊 Total fetched: ${totalFetched}`);
  console.log(`   ✅ Inserted: ${totalInserted}`);
  console.log(`   🔄 Updated: ${totalUpdated}`);
  console.log(`   ⏭️  Skipped: ${totalSkipped}`);
  console.log(`   📈 Total ATS jobs processed this run: ${totalProcessedThisRun} (MAX_TOTAL=${MAX_TOTAL_JOBS_PER_RUN})`);
  if (duplicateKeyErrors > 0) {
    console.log(`   ⚠️  Duplicate key errors (non-fatal): ${duplicateKeyErrors}`);
  }
  if (invalidGreenhouseConfigs > 0) {
    console.log(`   ⚠️  Invalid Greenhouse configs skipped: ${invalidGreenhouseConfigs}`);
  }
  if (totalErrors > 0) {
    console.log(`   ❌ Row-level failures: ${totalErrors}`);
  }
  console.log("=".repeat(50));

  // NOTE:
  // Job status is computed based on failure ratio:
  // - error : job crashed OR >20% rows failed
  // - warning : job completed but some rows failed (0% < ratio <= 20%)
  // - success : job completed with 0 failed rows
  //
  // Job-level crashes are handled in the outer catch block (lines 1469-1481)
  // and will set status to "error" before this code runs.
  let status: "success" | "warning" | "error";
  const failureRatio = totalProcessedThisRun > 0 ? totalErrors / totalProcessedThisRun : 0;
  
  if (failureRatio > 0.2) {
    // More than 20% rows failed => this is severe, mark as error
    status = "error";
  } else if (totalErrors > 0) {
    // Some rows failed but ratio is acceptable (0% < ratio <= 20%)
    status = "warning";
  } else {
    // No row failures at all
    status = "success";
  }

  // Send Discord log
  await sendCronDiscordLog({
    job: "sync-ats",
    status,
    stats: {
      fetched: totalFetched,
      processed: totalProcessedThisRun,
      inserted: totalInserted,
      updated: totalUpdated,
      skipped: totalSkipped,
      failed: totalErrors,
      duplicateKeyErrors: duplicateKeyErrors > 0 ? duplicateKeyErrors : undefined,
      maxTotal: MAX_TOTAL_JOBS_PER_RUN,
    },
  });

  // Ping Google sitemap (production only)
  if (process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(
        "https://www.google.com/ping?sitemap=https://workanywhere.pro/sitemap.xml"
      );
      if (!res.ok) {
        console.error("Failed to ping Google sitemap:", res.status);
      } else {
        console.log("✅ Pinged Google sitemap after ATS sync");
      }
    } catch (err) {
      console.error("Error pinging Google sitemap:", err);
    }
  }
}

if (require.main === module) {
  runSyncAts()
    .then(() => {
      console.log("\n✅ sync-ats.ts finished");
      process.exit(0);
    })
    .catch(async (err) => {
      const errorMsg = err instanceof Error ? err.message : String(err);
      console.error("\n❌ sync-ats.ts failed:", errorMsg);

      // Send Discord log for fatal error
      await sendCronDiscordLog({
        job: "sync-ats",
        status: "error",
        note: errorMsg,
      });

      process.exit(1);
    });
}

