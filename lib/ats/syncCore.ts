/**
 * ATS Sync Core Logic
 *
 * Shared core function for syncing jobs from ATS providers.
 * Used by both cli/sync-ats.ts and cli/sync-greenhouse.ts to avoid code duplication.
 *
 * Features:
 * - Supports multiple ATS providers (Greenhouse, Ashby, Lever, Workable, Jobicy)
 * - Idempotent job insert/update (based on source_job_id + checksum)
 * - Company-level error isolation (one company failure doesn't stop others)
 * - Rate limiting (delays between jobs and companies)
 * - Intelligent retry (via fetchWithRetry)
 * - Statistics tracking (inserted/updated/skipped/failed)
 */

import { createClient, SupabaseClient } from "@supabase/supabase-js";
import { makeJobChecksum } from "../hash";
import { inferJobCategoriesFromTitle } from "../jobs/classifyCategory";
import { generateCompanySlug } from "../generateCompanySlug";
import { buildJobSlug } from "../slug";
import { fetchGreenhouseJobs } from "./greenhouseClient";
import { fetchLeverJobs } from "./leverClient";
import { fetchWorkableJobs } from "./workableClient";
import { fetchAshbyJobs } from "./ashbyClient";
import { fetchJobicyJobs } from "./jobicyClient";
import { logRunStart, logCompanyStart, logCompanyEnd, logRunSummary, logInfo } from "./logger";

// ============================================================================
// Types
// ============================================================================

export type AtsProvider = "greenhouse" | "lever" | "workable" | "jobicy" | "ashby";

export interface AtsCompany {
  id: string;
  company_name: string;
  slug: string;
  ats_type: AtsProvider;
  base_url: string;
  supabase_company_id: string | null;
  is_active: boolean;
}

export interface NormalizedAtsJob {
  source: AtsProvider;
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

export interface SyncOptions {
  /**
   * Dry run mode - fetch and process jobs but don't write to database
   * Default: false
   */
  dryRun?: boolean;

  /**
   * Limit number of companies to process in this run
   * Default: undefined (no limit)
   */
  limitCompanies?: number;

  /**
   * Maximum jobs to process per company
   * Default: 100
   * Env: ATS_MAX_JOBS_PER_COMPANY
   */
  maxJobsPerCompany?: number;

  /**
   * Maximum total jobs to process in this run
   * Default: 1000
   * Env: ATS_MAX_TOTAL_JOBS_PER_RUN
   */
  maxTotalJobsPerRun?: number;

  /**
   * Delay in ms between processing individual jobs
   * Default: 200
   */
  delayBetweenJobs?: number;

  /**
   * Delay in ms between processing companies
   * Default: 500
   */
  delayBetweenCompanies?: number;

  /**
   * Filter to sync only specific ATS provider(s)
   * If not provided, syncs all active providers
   */
  providers?: AtsProvider[];

  /**
   * Filter to sync only specific company slugs
   * If not provided, syncs all active companies
   */
  companySlugs?: string[];
}

export interface SyncResult {
  totalFetched: number;
  totalInserted: number;
  totalUpdated: number;
  totalSkipped: number;
  totalErrors: number;
  duplicateKeyErrors: number;
  invalidGreenhouseConfigs: number;
  totalProcessedThisRun: number;
  providerStats: {
    [key: string]: {
      jobs: number;
      companies: number;
    };
  };
}

export interface CompanyProcessingResult {
  inserted: number;
  updated: number;
  skipped: number;
  errorMessage: string | null;
}

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Sleep for rate limiting
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Check if Greenhouse baseUrl is invalid
 */
function isInvalidGreenhouseBaseUrl(baseUrl: string | null | undefined): boolean {
  if (!baseUrl) return true;
  const trimmed = baseUrl.trim();
  if (!trimmed) return true;
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) return true;
  if (trimmed === "/jobs?content=true") return true;
  return false;
}

/**
 * Ensure a Supabase company exists for an ATS company, creating or linking as needed
 */
async function ensureSupabaseCompanyForAtsCompany(
  atsCompany: AtsCompany,
  supabase: SupabaseClient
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

/**
 * Update last sync metadata for an ATS company
 */
async function updateAtsCompanyLastSync(opts: {
  atsCompanyId: string;
  jobsProcessed: number;
  errorMessage?: string | null;
  supabase: SupabaseClient;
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

/**
 * Process a single ATS company's jobs
 */
async function processAtsCompany(
  atsCompany: AtsCompany,
  supabase: SupabaseClient,
  options: Required<SyncOptions>
): Promise<CompanyProcessingResult> {
  let inserted = 0;
  let updated = 0;
  let skipped = 0;
  let errorMessage: string | null = null;

  try {
    logCompanyStart(atsCompany.company_name, atsCompany.ats_type);

    // Guard: Skip Greenhouse companies with invalid baseUrl or missing slug
    if (atsCompany.ats_type === "greenhouse") {
      if (!atsCompany.slug || atsCompany.slug.trim() === "") {
        throw new Error(
          `Skipping company with missing slug – company=${atsCompany.company_name} baseUrl=${atsCompany.base_url}`
        );
      }
      if (isInvalidGreenhouseBaseUrl(atsCompany.base_url)) {
        throw new Error(
          `Skipping company with invalid baseUrl – company=${atsCompany.company_name} (slug=${atsCompany.slug}) baseUrl=${atsCompany.base_url}`
        );
      }
    }

    // Fetch jobs based on ATS type
    console.log(`  📡 Fetching jobs from ${atsCompany.ats_type}...`);
    let normalizedJobs: NormalizedAtsJob[] = [];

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
        return { inserted: 0, updated: 0, skipped: 0, errorMessage: null };
      default:
        console.warn(`  ⚠️  Unknown ATS type: ${atsCompany.ats_type}`);
        return { inserted: 0, updated: 0, skipped: 0, errorMessage: null };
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

    if (normalizedJobs.length === 0) {
      console.log("  ✅ No jobs to process");
      return { inserted: 0, updated: 0, skipped: 0, errorMessage: null };
    }

    // Apply per-company limit
    const jobsToProcess = normalizedJobs.slice(0, options.maxJobsPerCompany);
    console.log(
      `📊 ${atsCompany.company_name}: fetched ${normalizedJobs.length} jobs, processing ${jobsToProcess.length} this run (MAX_PER_COMPANY=${options.maxJobsPerCompany})`
    );

    // Ensure company exists and get company record
    const supabaseCompany = await ensureSupabaseCompanyForAtsCompany(
      atsCompany,
      supabase
    );

    if (!supabaseCompany) {
      throw new Error(`Failed to ensure company for ${atsCompany.company_name}`);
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

        // Dry run mode: skip actual database operations
        if (options.dryRun) {
          if (existingJobId) {
            updated++; // Would have updated
          } else {
            inserted++; // Would have inserted
          }
        } else {
          // Normal mode: perform actual insert/update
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
                skipped++;
              } else {
                throw insertError;
              }
            } else {
              inserted++;
            }
          }
        }

        // Rate limiting: small delay between jobs
        await sleep(options.delayBetweenJobs);
      } catch (error) {
        const errorMsg = error instanceof Error ? error.message : String(error);
        const errorCode = (error as any)?.code;

        // Check if this is a duplicate key error (23505)
        if (errorCode === "23505" || errorMsg.includes("duplicate key") || errorMsg.includes("23505")) {
          skipped++; // Count as skipped since it's non-fatal
          console.warn(
            `  ⚠️  Duplicate key error for job "${job.title}": ${errorMsg}`
          );
        } else {
          console.error(
            `  ❌ Error processing job "${job.title}":`,
            errorMsg
          );
          throw error; // Re-throw to be caught by outer try/catch
        }
      }
    }

    // Log per-company results using structured logger
    logCompanyEnd(atsCompany.company_name, atsCompany.ats_type, {
      inserted,
      updated,
      skipped,
      errorMessage: null,
    });

    return { inserted, updated, skipped, errorMessage: null };
  } catch (error) {
    errorMessage = error instanceof Error ? error.message : "Unknown error during ATS sync";

    logCompanyEnd(atsCompany.company_name, atsCompany.ats_type, {
      inserted,
      updated,
      skipped,
      errorMessage,
    });

    return { inserted, updated, skipped, errorMessage };
  }
}

// ============================================================================
// Main Sync Function
// ============================================================================

/**
 * Core ATS sync function - syncs jobs from ATS companies
 *
 * This function:
 * 1. Fetches active ATS companies from database
 * 2. Prioritizes and shuffles companies (Greenhouse valid → Ashby → Others → Greenhouse invalid)
 * 3. Processes each company (with error isolation)
 * 4. Updates company sync metadata
 * 5. Returns statistics
 *
 * @param supabase - Supabase client
 * @param options - Sync options
 * @returns Sync result with statistics
 */
export async function runAtsSyncCore(
  supabase: SupabaseClient,
  options: SyncOptions = {}
): Promise<SyncResult> {
  // Merge options with defaults
  const opts: Required<SyncOptions> = {
    dryRun: options.dryRun ?? false,
    limitCompanies: options.limitCompanies ?? undefined as any, // Will be handled below
    maxJobsPerCompany: options.maxJobsPerCompany ??
      Number(process.env.ATS_MAX_JOBS_PER_COMPANY ?? "100"),
    maxTotalJobsPerRun: options.maxTotalJobsPerRun ??
      Number(process.env.ATS_MAX_TOTAL_JOBS_PER_RUN ?? "1000"),
    delayBetweenJobs: options.delayBetweenJobs ?? 200,
    delayBetweenCompanies: options.delayBetweenCompanies ?? 500,
    providers: options.providers ?? [],
    companySlugs: options.companySlugs ?? [],
  };

  // Log run start with options
  logRunStart(opts);

  // Fetch active ATS configs
  console.log("📋 Fetching active ATS company configurations...");

  let query = supabase
    .from("ats_companies")
    .select("*")
    .eq("is_active", true);

  // Apply provider filter if specified
  if (opts.providers.length > 0) {
    query = query.in("ats_type", opts.providers);
  }

  // Apply company slug filter if specified
  if (opts.companySlugs.length > 0) {
    query = query.in("slug", opts.companySlugs);
  }

  const { data: atsCompanies, error: fetchError } = await query.order("company_name", { ascending: true });

  if (fetchError) {
    throw new Error(`Error fetching ATS companies: ${fetchError.message}`);
  }

  if (!atsCompanies || atsCompanies.length === 0) {
    console.log("✅ No active ATS companies found (or filtered out). Exiting.");
    return {
      totalFetched: 0,
      totalInserted: 0,
      totalUpdated: 0,
      totalSkipped: 0,
      totalErrors: 0,
      duplicateKeyErrors: 0,
      invalidGreenhouseConfigs: 0,
      totalProcessedThisRun: 0,
      providerStats: {},
    };
  }

  console.log(`📊 Found ${atsCompanies.length} active ATS company(ies)\n`);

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
  let shuffledCompanies = [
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

  // Apply limitCompanies if specified
  if (options.limitCompanies && options.limitCompanies > 0) {
    const originalCount = shuffledCompanies.length;
    shuffledCompanies = shuffledCompanies.slice(0, options.limitCompanies);
    logInfo(`Limiting to first ${shuffledCompanies.length} of ${originalCount} companies`);
  }

  // Provider stats tracking
  const providerStats: { [key: string]: { jobs: number; companies: number } } = {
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
  let duplicateKeyErrors = 0;
  let totalProcessedThisRun = 0;
  let invalidGreenhouseConfigs = 0;

  // Process each ATS company
  for (const atsCompany of shuffledCompanies) {
    // Check global limit before processing company
    const remaining = opts.maxTotalJobsPerRun - totalProcessedThisRun;
    if (remaining <= 0) {
      console.log(
        `⏹️ Reached global ATS limit (MAX_TOTAL=${opts.maxTotalJobsPerRun}), skipping remaining companies in this run.`
      );
      break;
    }

    // Process company with error isolation
    const result = await processAtsCompany(atsCompany, supabase, opts);

    // Handle errors
    if (result.errorMessage) {
      // Check if it's an invalid Greenhouse config error
      if (
        atsCompany.ats_type === "greenhouse" &&
        (result.errorMessage.includes("missing slug") || result.errorMessage.includes("invalid baseUrl"))
      ) {
        invalidGreenhouseConfigs++;
      }
      totalErrors++;
    }

    // Update totals
    totalInserted += result.inserted;
    totalUpdated += result.updated;
    totalSkipped += result.skipped;
    const processedThisCompany = result.inserted + result.updated + result.skipped;
    totalProcessedThisRun += processedThisCompany;

    // Track provider stats
    if (providerStats[atsCompany.ats_type]) {
      providerStats[atsCompany.ats_type].jobs += processedThisCompany;
      providerStats[atsCompany.ats_type].companies += 1;
    }

    // Update last sync metadata
    await updateAtsCompanyLastSync({
      atsCompanyId: atsCompany.id,
      jobsProcessed: processedThisCompany,
      errorMessage: result.errorMessage,
      supabase,
    });

    // Rate limiting: delay between companies
    await sleep(opts.delayBetweenCompanies);
  }

  // Handle Jobicy globally (if configured)
  const jobicyConfig = atsCompanies.find((c) => c.ats_type === "jobicy");
  if (jobicyConfig) {
    const remaining = opts.maxTotalJobsPerRun - totalProcessedThisRun;
    if (remaining <= 0) {
      console.log(
        `⏹️ Reached global ATS limit (MAX_TOTAL=${opts.maxTotalJobsPerRun}), skipping Jobicy in this run.`
      );
    } else {
      try {
        console.log(`\n🌐 Processing Jobicy (global source)...`);
        const fetchedJobicyJobs = await fetchJobicyJobs(jobicyConfig.base_url);

        // Filter jobs with valid description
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
            `📊 Jobicy: fetched ${jobicyJobs.length} jobs, processing ${jobicyJobsToProcess.length} this run (MAX_TOTAL=${opts.maxTotalJobsPerRun}, remaining=${remaining})`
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

              await sleep(opts.delayBetweenJobs);
            } catch (error) {
              const errorMessage = error instanceof Error ? error.message : String(error);
              const errorCode = (error as any)?.code;

              if (errorCode === "23505" || errorMessage.includes("duplicate key") || errorMessage.includes("23505")) {
                duplicateKeyErrors++;
                skipped++;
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

  // Log final summary
  logRunSummary(
    {
      totalCompanies: shuffledCompanies.length,
      totalJobs: totalProcessedThisRun,
      inserted: totalInserted,
      updated: totalUpdated,
      skipped: totalSkipped,
      failed: 0, // Individual job failures are counted in totalErrors
      duplicateKeyErrors,
      invalidGreenhouseConfigs,
      errors: totalErrors,
    },
    opts.dryRun
  );

  return {
    totalFetched,
    totalInserted,
    totalUpdated,
    totalSkipped,
    totalErrors,
    duplicateKeyErrors,
    invalidGreenhouseConfigs,
    totalProcessedThisRun,
    providerStats,
  };
}
