// scripts/retry-company-logos.ts
// CLI script untuk retry company logos (mirip dengan /api/cron/retry-company-logos)
// Usage: tsx scripts/retry-company-logos.ts [--limit=25] [--concurrency=5] [--budgetMs=240000] [--ids=uuid1,uuid2] [--names=Company1,Company2]
//
// Default behavior: backfill companies with pending/failed logo status
// Logo Pipeline V3: Remotive -> Google -> Fallback SVG

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { logCronToDiscord } from "@/lib/discord-logger";
import { getCompanyLogoUrl, shouldUpdateLogo, getLogoSource, type LogoSource } from "@/lib/media/logo";
import { parseHost, inferHostFromName, inferCompanyHostFromJobUrls } from "@/lib/utils/domain";
import { generateAndPersistFallbackLogo } from "@/lib/logos/generateAndPersistFallbackLogo";
import pMap from "p-map";

const DEFAULT_BATCH_SIZE = 25;
const DEFAULT_TIME_BUDGET_MS = 240000; // 4 minutes
const DEFAULT_CONCURRENCY = 5;

/**
 * Parse CLI arguments
 */
function parseArgs(): {
  ids: string[] | null;
  names: string[] | null;
  backfillNulls: boolean;
  limit: number;
  concurrency: number;
  budgetMs: number;
} {
  const args = process.argv.slice(2);

  let ids: string[] | null = null;
  let names: string[] | null = null;
  let backfillNulls = true; // Default to backfill for cron usage
  let limit = DEFAULT_BATCH_SIZE;
  let concurrency = DEFAULT_CONCURRENCY;
  let budgetMs = DEFAULT_TIME_BUDGET_MS;

  for (const arg of args) {
    if (arg.startsWith("--ids=")) {
      const value = arg.split("=")[1];
      if (value) {
        ids = value.split(",").map(id => id.trim()).filter(id => id.length > 0);
        backfillNulls = false; // If ids provided, don't backfill
      }
    } else if (arg.startsWith("--names=")) {
      const value = arg.split("=")[1];
      if (value) {
        names = value.split(",").map(name => name.trim()).filter(name => name.length > 0);
        backfillNulls = false; // If names provided, don't backfill
      }
    } else if (arg.startsWith("--backfillNulls=")) {
      const value = arg.split("=")[1];
      backfillNulls = value === "true" || value === "1";
    } else if (arg.startsWith("--limit=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value >= 1 && value <= 500) {
        limit = value;
      }
    } else if (arg.startsWith("--concurrency=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value >= 1 && value <= 10) {
        concurrency = value;
      }
    } else if (arg.startsWith("--budgetMs=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value >= 30000 && value <= 240000) {
        budgetMs = value;
      }
    }
  }

  return { ids, names, backfillNulls, limit, concurrency, budgetMs };
}

type Company = {
  id: string;
  name: string;
  domain: string | null;
  logo_url: string | null;
  logo_source: string | null;
  logo_status: string | null;
  linkedin_url: string | null;
  careers_url: string | null;
  website_url: string | null;
};

type ProcessResult = {
  companyId: string;
  companyName: string;
  domain: string | null;
  success: boolean;
  logoUrl: string | null;
  source: LogoSource;
  previousSource: LogoSource;
  error?: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SupabaseClient = any;

/**
 * Re-parse domain for a company
 * Priority: existing domain -> inferHostFromName -> company URLs -> job URLs
 */
async function reparseDomain(
  company: Company,
  supabase: SupabaseClient
): Promise<string | null> {
  // If domain exists, validate it
  if (company.domain) {
    const parsed = parseHost(company.domain);
    if (parsed) return parsed;
  }

  // Try to infer from company name
  if (company.name) {
    const fromName = inferHostFromName(company.name);
    if (fromName) return fromName;
  }

  // Try company URLs (linkedin, careers, website)
  const urlCandidates = [
    company.linkedin_url,
    company.careers_url,
    company.website_url,
  ];

  for (const url of urlCandidates) {
    if (url) {
      const parsed = parseHost(url);
      if (parsed) return parsed;
    }
  }

  // Try job URLs as last resort
  try {
    const { data: jobs } = await supabase
      .from("jobs")
      .select("source_url, apply_url")
      .eq("company_id", company.id)
      .limit(5);

    if (jobs && jobs.length > 0) {
      for (const job of jobs as { source_url: string | null; apply_url: string | null }[]) {
        const hostFromSrc = inferCompanyHostFromJobUrls(job.source_url, null);
        const hostFromApp = inferCompanyHostFromJobUrls(null, job.apply_url);
        const host = hostFromSrc || hostFromApp;
        if (host) return host;
      }
    }
  } catch (error) {
    // Silently fail
  }

  return null;
}

/**
 * Check if company has remotive logo from jobs
 */
async function getRemotiveLogoFromJobs(
  companyId: string,
  supabase: SupabaseClient
): Promise<string | null> {
  try {
    const { data: jobs } = await supabase
      .from('jobs')
      .select('company_logo')
      .eq('company_id', companyId)
      .eq('source', 'remotive')
      .not('company_logo', 'is', null)
      .limit(1);

    if (jobs && jobs.length > 0) {
      const logoUrl = (jobs as { company_logo: string | null }[])[0].company_logo;
      if (logoUrl && typeof logoUrl === 'string' && logoUrl.includes('remotive.com')) {
        return logoUrl;
      }
    }
  } catch (error) {
    // Silently fail
  }
  return null;
}

/**
 * Process a single company logo recheck
 * Logo Pipeline V3: Remotive -> Google -> Fallback
 */
async function processCompanyLogoRecheck(
  company: Company,
  supabase: SupabaseClient
): Promise<ProcessResult> {
  const previousSource = getLogoSource(company.logo_url);

  const result: ProcessResult = {
    companyId: company.id,
    companyName: company.name,
    domain: null,
    success: false,
    logoUrl: null,
    source: 'none',
    previousSource,
  };

  try {
    // Early domain validation - Logo Pipeline V3
    if (!company.domain || company.domain.trim() === '') {
      // Generate fallback SVG for companies with no domain
      const fallbackResult = await generateAndPersistFallbackLogo({
        supabase,
        companyId: company.id,
        companyName: company.name,
        existingLogoUrl: company.logo_url,
      });

      if (fallbackResult.ok) {
        result.success = true;
        result.logoUrl = fallbackResult.logoUrl || null;
        result.source = 'fallback';
        return result;
      } else {
        // If fallback generation fails, mark as no-domain
        await supabase
          .from('companies')
          .update({
            logo_status: 'no-domain',
            logo_checked_at: new Date().toISOString(),
          })
          .eq('id', company.id);
        result.error = `fallback-failed: ${fallbackResult.error}`;
        return result;
      }
    }

    // Validate domain using parseHost
    const validatedDomain = parseHost(company.domain);
    if (!validatedDomain) {
      // Domain is blocked or invalid - update status to 'blocked'
      await supabase
        .from('companies')
        .update({
          logo_status: 'blocked',
          logo_checked_at: new Date().toISOString(),
        })
        .eq('id', company.id);
      result.error = 'skip(blocked-domain): domain is blocked or invalid';
      return result;
    }

    result.domain = validatedDomain;

    // Logo Pipeline V3: Check for remotive logo from jobs first
    const remotiveLogo = await getRemotiveLogoFromJobs(company.id, supabase);
    const currentLogoUrl = remotiveLogo || company.logo_url;

    // Fetch logo using Logo Pipeline V3 provider sequence
    const logoResult = await getCompanyLogoUrl(
      validatedDomain,
      currentLogoUrl,
      company.name
    );
    result.source = logoResult.source;

    // Normalize current and new logo URLs
    const currentLogo = company.logo_url && company.logo_url.trim() !== '' ? company.logo_url : null;
    let newLogo = logoResult?.url && logoResult.source !== 'none' ? logoResult.url : null;
    let finalSource: LogoSource = logoResult.source;

    // If all providers failed, generate fallback SVG
    if (!newLogo && logoResult.source === 'none') {
      const fallbackResult = await generateAndPersistFallbackLogo({
        supabase,
        companyId: company.id,
        companyName: company.name,
        existingLogoUrl: company.logo_url,
      });

      if (fallbackResult.ok && fallbackResult.logoUrl) {
        newLogo = fallbackResult.logoUrl;
        finalSource = 'fallback';
        result.source = 'fallback';
      }
    }

    // Prepare update data
    const checkedAt = new Date().toISOString();
    let updateData: {
      logo_url?: string | null;
      logo_source: string | null;
      logo_status: string;
      logo_checked_at: string;
      updated_at: string;
    } = {
      logo_source: finalSource === 'none' ? null : (finalSource === 'fallback' ? 'generated' : finalSource),
      logo_status: newLogo ? 'ok' : 'failed',
      logo_checked_at: checkedAt,
      updated_at: checkedAt,
    };

    if (newLogo) {
      // Logo found (remotive/google/generated) - update with new logo
      updateData.logo_url = newLogo;
      // Ensure logo_source matches the provider
      if (finalSource === 'fallback') {
        updateData.logo_source = 'generated';
      } else {
        updateData.logo_source = finalSource;
      }
    }

    // Decide if we should write to database
    let shouldWrite = false;

    if (!currentLogo) {
      // Never had a logo → always write
      shouldWrite = true;
    } else if (newLogo) {
      // Already has logo → use no-downgrade rule
      if (shouldUpdateLogo(currentLogo, newLogo)) {
        shouldWrite = true;
      }
    } else {
      // No new logo found, but we should still update status and checked_at
      // Only update if status is different or checked_at is null
      if (company.logo_status !== 'failed' || !company.logo_status) {
        shouldWrite = true;
      }
    }

    if (shouldWrite) {
      // Update company with logo V2 fields
      const { error: updateError } = await supabase
        .from('companies')
        .update(updateData)
        .eq('id', company.id);

      if (updateError) {
        result.error = updateError.message;
        return result;
      }

      result.success = true;
      result.logoUrl = newLogo || null;
      return result;
    } else {
      // Skip because of downgrade or no change needed
      if (newLogo) {
        result.error = `skip(downgrade): current=${previousSource} new=${result.source}`;
      } else {
        result.error = 'skip(no-change): status already up to date';
      }
      return result;
    }
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
    return result;
  }
}

async function main() {
  const route = "/api/cron/retry-company-logos";
  const startedAt = Date.now();

  // Parse CLI arguments
  const { ids, names, backfillNulls, limit, concurrency, budgetMs } = parseArgs();

  // Validate: must have either ids, names, or backfillNulls
  if (!ids && !names && !backfillNulls) {
    console.error("❌ Error: Must provide either --ids, --names, or use default backfillNulls=true");
    process.exit(1);
  }

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    console.error(`❌ Error: Missing required environment variables: ${missing.join(', ')}`);
    process.exit(1);
  }

  // Initialize Supabase client
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Log configuration
  console.log(`[retry-logos] Starting logo retry CLI`);
  console.log(`[retry-logos] Config: limit=${limit}, concurrency=${concurrency}, budgetMs=${budgetMs}ms`);
  console.log(`[retry-logos] Mode: ${backfillNulls ? 'backfill' : ids ? `ids=${ids.length}` : `names=${names?.length || 0}`}\n`);

  // Send START notification to Discord
  try {
    await logCronToDiscord({
      route,
      status: "START",
      meta: { ids: ids?.length, names: names?.length, backfillNulls, limit, concurrency, budgetMs, mode: "cli" },
    });
  } catch (err) {
    console.warn("[retry-logos] Failed to send Discord START log:", err);
  }

  try {
    let companies: Company[] = [];

    if (backfillNulls) {
      // Logo Pipeline V3: Backfill mode - select companies with valid domain and status 'pending'/'failed' (or null for backward compatibility)
      // Skip: 'ok', 'blocked', 'no-domain'
      let query = supabase
        .from('companies')
        .select('id, name, domain, logo_url, logo_source, logo_status, linkedin_url, careers_url, website_url')
        .not('domain', 'is', null)
        .neq('domain', '')
        .or('logo_status.is.null,logo_status.eq.pending,logo_status.eq.failed')
        .order('created_at', { ascending: true }) // Process oldest first
        .limit(limit);

      const { data: nullLogoCompanies, error: fetchError } = await query;

      if (fetchError) {
        throw new Error(`Failed to fetch companies with null logo_url: ${fetchError.message}`);
      }

      if (!nullLogoCompanies || nullLogoCompanies.length === 0) {
        const durationMs = Date.now() - startedAt;
        console.log(`[retry-logos] ✅ All companies already have logos!`);
        
        await logCronToDiscord({
          route,
          status: "DONE",
          meta: {
            processed: 0,
            updated: 0,
            skipped: 0,
            failed: 0,
            durationMs,
            message: 'All companies already have logos!',
            mode: "cli",
          },
        });

        return;
      }

      companies = nullLogoCompanies;
    } else {
      // Resolve names to ids if provided
      let companyIds: string[] = [];
      if (ids) {
        companyIds = ids;
      } else if (names) {
        const { data: companiesFromNames, error: nameError } = await supabase
          .from('companies')
          .select('id, name')
          .in('name', names);

        if (nameError) {
          throw new Error(`Failed to resolve names: ${nameError.message}`);
        }

        if (!companiesFromNames || companiesFromNames.length === 0) {
          const durationMs = Date.now() - startedAt;
          console.log(`[retry-logos] ⚠️  No companies found for provided names`);
          
          await logCronToDiscord({
            route,
            status: "DONE",
            meta: {
              processed: 0,
              updated: 0,
              skipped: 0,
              failed: 0,
              durationMs,
              message: 'No companies found for provided names',
              mode: "cli",
            },
          });

          return;
        }

        companyIds = companiesFromNames.map(c => c.id);
      }

      // Fetch companies by ids (Logo V2: include logo_status fields)
      const { data: fetchedCompanies, error: fetchError } = await supabase
        .from('companies')
        .select('id, name, domain, logo_url, logo_source, logo_status, linkedin_url, careers_url, website_url')
        .in('id', companyIds)
        .limit(limit);

      if (fetchError) {
        throw new Error(`Failed to fetch companies: ${fetchError.message}`);
      }

      if (!fetchedCompanies || fetchedCompanies.length === 0) {
        const durationMs = Date.now() - startedAt;
        console.log(`[retry-logos] ⚠️  No companies found for provided ids`);
        
        await logCronToDiscord({
          route,
          status: "DONE",
          meta: {
            processed: 0,
            updated: 0,
            skipped: 0,
            failed: 0,
            durationMs,
            message: 'No companies found for provided ids',
            mode: "cli",
          },
        });

        return;
      }

      companies = fetchedCompanies;
    }

    console.log(`[retry-logos] Processing ${companies.length} companies...\n`);

    // Process companies in parallel with limited concurrency
    const results = await pMap(
      companies,
      (company) => processCompanyLogoRecheck(company, supabase),
      { concurrency }
    );

    // Calculate summary
    const processed = results.length;
    const updated = results.filter(r => r.success && r.source !== 'fallback').length;
    const remotiveOk = results.filter(r => r.success && r.source === 'remotive').length;
    const googleOk = results.filter(r => r.success && r.source === 'google').length;
    const fallbackGenerated = results.filter(r => r.success && r.source === 'fallback').length;
    const skipped = results.filter(r => !r.success && r.error?.startsWith('skip(downgrade)')).length;
    const failed = results.filter(r => !r.success && !r.error?.startsWith('skip(downgrade)')).length;

    // Log successful updates
    results
      .filter(r => r.success)
      .forEach(r => {
        console.log(`🖼️  Logo → ${r.companyName} | ${r.domain} | source: ${r.source} | ${r.logoUrl}`);
      });

    // Log skipped (downgrade)
    results
      .filter(r => !r.success && r.error?.startsWith('skip(downgrade)'))
      .forEach(r => {
        console.log(`🖼️  ${r.error} | ${r.companyName}`);
      });

    // Log failures
    results
      .filter(r => !r.success && !r.error?.startsWith('skip(downgrade)'))
      .forEach(r => {
        console.warn(`⚠️  Failed: ${r.companyName} (${r.domain}): ${r.error}`);
      });

    const durationMs = Date.now() - startedAt;

    // Print summary
    console.log(`\n[retry-logos] ──────────────────────────────────────`);
    console.log(`[retry-logos] ✅ Summary:`);
    console.log(`[retry-logos]   Processed: ${processed}`);
    console.log(`[retry-logos]   Updated: ${updated} (remotive: ${remotiveOk}, google: ${googleOk}, fallback: ${fallbackGenerated})`);
    console.log(`[retry-logos]   Skipped: ${skipped}`);
    console.log(`[retry-logos]   Failed: ${failed}`);
    console.log(`[retry-logos]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[retry-logos] ──────────────────────────────────────`);

    // Send DONE notification to Discord
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        processed,
        updated,
        remotiveOk,
        googleOk,
        fallbackGenerated,
        skipped,
        failed,
        durationMs,
        mode: "cli",
      },
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error('[retry-logos] ❌ Error:', error);

    // Send ERROR notification to Discord
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: { durationMs, mode: "cli" },
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error('[retry-logos] ❌ Unhandled error:', err);
  process.exit(1);
});

