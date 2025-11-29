/**
 * Company TechStack Daily Maintenance CLI
 *
 * Light-weight daily cron for new companies only.
 * Processes recent companies (created in last 7 days) that don't have tech stack data yet.
 *
 * Strategy:
 * 1. Fetch NEW companies (created in last 7 days) without tech stack
 * 2. Process up to MAX_COMPANIES_PER_DAILY_RUN (default: 10)
 * 3. Discovery → TechStack → Save
 * 4. Respect Serper quota limits
 *
 * Usage:
 *   npm run company:techstack:daily
 *
 * Environment variables:
 *   SERPER_API_KEY                 - Serper.dev API key (required)
 *   MAX_COMPANIES_PER_DAILY_RUN    - Max companies to process (default: 10)
 *   MAX_SERPER_QUERIES_PER_RUN     - Max Serper queries per run (default: 15)
 *   OPENAI_API_KEY or DEEPSEEK_API_KEY - AI provider key (required)
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import { discoverCompanyUrls, hasDiscoveryData, type CompanyDiscoveryResult } from "../lib/companies/discoveryEngine";
import { inferTechStack, saveTechStack, type TechStackResult } from "../lib/companies/techstackEngine";

// Configuration
const MAX_COMPANIES_PER_DAILY_RUN = Number(
  process.env.MAX_COMPANIES_PER_DAILY_RUN ?? "10"
);
const MAX_SERPER_QUERIES_PER_RUN = Number(process.env.MAX_SERPER_QUERIES_PER_RUN ?? "15");
const DAYS_LOOKBACK = 7; // Only process companies created in last N days

// Stats tracking
let serperQueriesUsed = 0;
let companiesProcessed = 0;
let successCount = 0;
let failedCount = 0;
let skippedCount = 0;

type CompanyRow = {
  id: string;
  name: string | null;
  domain: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  created_at: string;
};

/**
 * Get company IDs that have jobs (helper for daily mode)
 * Uses pagination to fetch ALL jobs (not just first 1000)
 */
async function getCompanyIdsWithJobs(supabase: any): Promise<string[]> {
  const JOBS_PAGE_SIZE = 1000;
  let from = 0;
  let to = JOBS_PAGE_SIZE - 1;
  const allCompanyIds: string[] = [];
  let totalCount: number | null = null;

  while (true) {
    const { data, error, count } = await supabase
      .from("jobs")
      .select("company_id", { count: "exact" })
      .not("company_id", "is", null)
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch jobs for company_ids: ${error.message}`);
    }

    if (!data || data.length === 0) {
      break;
    }

    const ids = (data as Array<{ company_id: string }>)
      .map((row) => row.company_id)
      .filter((id: string | null): id is string => Boolean(id));

    allCompanyIds.push(...ids);

    if (totalCount == null) {
      totalCount = count ?? null;
    }

    from += JOBS_PAGE_SIZE;
    to += JOBS_PAGE_SIZE;

    if (totalCount != null && from >= totalCount) {
      break;
    }
  }

  const uniqueIds = Array.from(new Set(allCompanyIds));
  console.log(
    `[daily] Fetched ${allCompanyIds.length} job rows, ${uniqueIds.length} distinct companies with jobs`
  );

  return uniqueIds;
}

/**
 * Get company IDs that already have tech stack (helper for daily mode)
 * Uses pagination to fetch ALL tech stack rows (not just first 1000)
 */
async function getCompanyIdsWithTechStack(supabase: any): Promise<string[]> {
  const TECHSTACK_PAGE_SIZE = 1000;
  let from = 0;
  let to = TECHSTACK_PAGE_SIZE - 1;
  const allCompanyIds: string[] = [];
  let totalCount: number | null = null;

  while (true) {
    const { data, error, count } = await supabase
      .from("company_tech_stack")
      .select("company_id", { count: "exact" })
      .range(from, to);

    if (error) {
      throw new Error(`Failed to fetch company_ids with tech stack: ${error.message}`);
    }

    if (!data || data.length === 0) {
      break;
    }

    const ids = (data as Array<{ company_id: string | null }>)
      .map((row) => row.company_id)
      .filter((id): id is string => Boolean(id));

    allCompanyIds.push(...ids);

    if (totalCount == null) {
      totalCount = count ?? null;
    }

    from += TECHSTACK_PAGE_SIZE;
    to += TECHSTACK_PAGE_SIZE;

    if (totalCount != null && from >= totalCount) {
      break;
    }
  }

  const uniqueIds = Array.from(new Set(allCompanyIds));
  console.log(
    `[daily] Fetched ${allCompanyIds.length} tech stack rows, ${uniqueIds.length} distinct companies with tech stack`
  );

  return uniqueIds;
}

/**
 * Fetch NEW companies (created in last N days) that need tech stack
 *
 * Criteria:
 * - Created in last N days
 * - Has at least one job
 * - Does NOT have tech stack yet
 */
async function fetchNewCompaniesForTechStack(
  supabase: any,
  limit: number,
  daysLookback: number
): Promise<CompanyRow[]> {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysLookback);
  const cutoffIso = cutoffDate.toISOString();

  // Fetch both lists in parallel
  const [idsWithJobs, idsWithTechStack] = await Promise.all([
    getCompanyIdsWithJobs(supabase),
    getCompanyIdsWithTechStack(supabase),
  ]);

  const techStackSet = new Set(idsWithTechStack);
  const jobsSet = new Set(idsWithJobs);

  // Companies that have jobs but no tech stack
  const needingBackfillIds = idsWithJobs.filter(
    (id) => !techStackSet.has(id)
  );

  console.log(
    `[daily] Total companies with jobs: ${idsWithJobs.length}`
  );
  console.log(
    `[daily] Total companies with tech stack: ${idsWithTechStack.length}`
  );
  console.log(
    `[daily] Total companies needing tech stack: ${needingBackfillIds.length}`
  );

  // Now fetch companies created in last N days from the needing-backfill set
  if (needingBackfillIds.length === 0) {
    console.log(`[daily] No companies need tech stack (all have tech stack or no jobs)`);
    return [];
  }

  const { data: recentCompanies, error: recentError } = await supabase
    .from("companies")
    .select(`
      id,
      name,
      domain,
      website_url,
      linkedin_url,
      created_at
    `)
    .in("id", needingBackfillIds)
    .gte("created_at", cutoffIso)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (recentError) {
    throw new Error(`Failed to fetch recent companies: ${recentError.message}`);
  }

  const result = (recentCompanies || []) as CompanyRow[];

  console.log(
    `[daily] ${result.length} NEW companies (created in last ${daysLookback} days) need tech stack`
  );

  return result;
}

/**
 * Safe Serper search with quota guard
 *
 * Returns discovery result or null if:
 * - Quota exceeded
 * - Serper disabled (no API key)
 */
async function safeSerperSearch(
  companyName: string
): Promise<CompanyDiscoveryResult> {
  if (serperQueriesUsed >= MAX_SERPER_QUERIES_PER_RUN) {
    console.log(
      `[daily] Max Serper queries per run (${MAX_SERPER_QUERIES_PER_RUN}) reached, skipping discovery for: ${companyName}`
    );
    // Return empty discovery result (quota exceeded)
    return {
      website: null,
      linkedin: null,
      github: null,
      crunchbase: null,
      stackshare: null,
      domain: null,
    };
  }

  // Attempt discovery
  const result = await discoverCompanyUrls(companyName);

  // Only increment counter if Serper was actually used (not disabled)
  // If result has any data OR if we got an actual response (even if empty),
  // it means Serper was enabled and we used a query
  // Note: discoverCompanyUrls logs "Serper disabled" message internally
  if (result && hasDiscoveryData(result)) {
    serperQueriesUsed += 1;
    console.log(`[daily] Serper query ${serperQueriesUsed}/${MAX_SERPER_QUERIES_PER_RUN}`);
  }

  return result;
}

/**
 * Process a single company: discovery → tech stack inference → save
 */
async function processCompany(
  supabase: any,
  company: CompanyRow
): Promise<{ success: boolean; reason?: string }> {
  const companyName = company.name || "(unknown)";

  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`[daily] Processing: ${companyName} (${company.id})`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

  // Step 1: Discovery (Serper)
  let discovery: CompanyDiscoveryResult;

  // Use existing URLs if available, otherwise run discovery
  if (company.linkedin_url || company.website_url) {
    console.log(`[daily] Company already has some URLs, using existing data`);
    discovery = {
      website: company.website_url,
      linkedin: company.linkedin_url,
      github: null,
      crunchbase: null,
      stackshare: null,
      domain: company.domain,
    };
  } else {
    discovery = await safeSerperSearch(companyName);

    // Update company with discovered URLs (if we found any)
    if (hasDiscoveryData(discovery)) {
      const updatePayload: any = {};

      if (discovery.website && !company.website_url) {
        updatePayload.website_url = discovery.website;
      }
      if (discovery.linkedin && !company.linkedin_url) {
        updatePayload.linkedin_url = discovery.linkedin;
      }
      if (discovery.domain && !company.domain) {
        updatePayload.domain = discovery.domain;
      }

      if (Object.keys(updatePayload).length > 0) {
        const { error: updateError } = await supabase
          .from("companies")
          .update(updatePayload)
          .eq("id", company.id);

        if (updateError) {
          console.warn(`[daily] Failed to update company URLs: ${updateError.message}`);
        } else {
          console.log(`[daily] ✅ Updated company with discovered URLs`);
        }
      }
    }
  }

  // Step 2: Tech stack inference (AI)
  const techStack = await inferTechStack(company.id, companyName, discovery, supabase);

  if (!techStack) {
    return { success: false, reason: "No tech stack signals available" };
  }

  // Step 3: Save tech stack
  const saveResult = await saveTechStack(supabase, company.id, techStack);

  if (!saveResult.success) {
    return { success: false, reason: saveResult.error || "Failed to save tech stack" };
  }

  return { success: true };
}

/**
 * Main daily maintenance function
 */
export async function runDailyTechStackMaintenance() {
  const startedAt = Date.now();

  console.log(`\n╔════════════════════════════════════════════════════════════╗`);
  console.log(`║  Company TechStack Daily Maintenance                      ║`);
  console.log(`╚════════════════════════════════════════════════════════════╝`);
  console.log(`Mode: Daily (NEW companies only)`);
  console.log(`Lookback period: ${DAYS_LOOKBACK} days`);
  console.log(`Max companies per run: ${MAX_COMPANIES_PER_DAILY_RUN}`);
  console.log(`Max Serper queries per run: ${MAX_SERPER_QUERIES_PER_RUN}`);
  console.log(``);

  // Validate environment
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required env: ${missing.join(", ")}`);
  }

  // Note: SERPER_API_KEY is optional - if missing, discovery will be skipped
  // (the serper client will log a one-time warning on first use)

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Fetch NEW companies for processing
  const companies = await fetchNewCompaniesForTechStack(
    supabase,
    MAX_COMPANIES_PER_DAILY_RUN,
    DAYS_LOOKBACK
  );

  if (companies.length === 0) {
    console.log(`\n✅ No new companies need tech stack processing!`);
    return;
  }

  console.log(`\n📊 Processing ${companies.length} new companies...\n`);

  // Process each company
  for (const company of companies) {
    companiesProcessed++;

    const result = await processCompany(supabase, company);

    if (result.success) {
      successCount++;
    } else {
      if (result.reason === "Serper quota exceeded") {
        skippedCount++;
        console.log(`⏭️  Skipped remaining companies due to quota limit`);
        break; // Stop processing if quota exceeded
      } else {
        failedCount++;
        console.log(`❌ Failed: ${result.reason}`);
      }
    }

    // Stop if we've hit the max companies limit
    if (companiesProcessed >= MAX_COMPANIES_PER_DAILY_RUN) {
      console.log(`\n⏹️  Reached MAX_COMPANIES_PER_DAILY_RUN limit`);
      break;
    }
  }

  const durationMs = Date.now() - startedAt;
  const durationSec = (durationMs / 1000).toFixed(1);

  // Final summary
  console.log(`\n╔════════════════════════════════════════════════════════════╗`);
  console.log(`║  DAILY SUMMARY                                             ║`);
  console.log(`╚════════════════════════════════════════════════════════════╝`);
  console.log(`Companies processed: ${companiesProcessed}`);
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Failed: ${failedCount}`);
  console.log(`⏭️  Skipped: ${skippedCount}`);
  console.log(`🔍 Serper queries used: ${serperQueriesUsed} / ${MAX_SERPER_QUERIES_PER_RUN}`);
  console.log(`⏱️  Duration: ${durationSec}s`);
  console.log(``);

  if (failedCount > 0) {
    console.log(`⚠️  ${failedCount} companies failed. Check logs above for details.`);
  }

  console.log(`\n✨ Daily maintenance complete!\n`);
}

if (require.main === module) {
  runDailyTechStackMaintenance().catch((err) => {
    console.error("\n❌ Fatal error:", err);
    process.exit(1);
  });
}
