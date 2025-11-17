// app/api/cron/retry-company-logos/route.ts
// Logo Pipeline V3: Force recheck endpoint to re-fetch company logos
// - GET params: ids (comma-separated UUIDs) OR names (comma-separated)
// - Only processes companies with valid domain and status 'pending'/'failed'
// - Skips: 'ok', 'blocked', 'no-domain'
// - Provider priority: Remotive -> Google -> Fallback SVG
// - Updates logo_url, logo_source, logo_status, logo_checked_at
// - Discord logs: START and DONE with counts
//
// Example usage:
// Re-run for specific companies by name:
//   /api/cron/retry-company-logos?secret=YOUR_SECRET&names=Obsidian,Mercor
//
// Re-run for specific companies by id:
//   /api/cron/retry-company-logos?secret=YOUR_SECRET&ids=uuid1,uuid2
//
// Backfill all companies with pending/failed status:
//   /api/cron/retry-company-logos?secret=YOUR_SECRET&backfillNulls=true&limit=100

import { createClient } from "@/lib/supabase/server-admin";
import { isAuthorized } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";
import { getCompanyLogoUrl, shouldUpdateLogo, getLogoSource, type LogoSource } from "@/lib/media/logo";
import { parseHost, inferHostFromName, inferCompanyHostFromJobUrls } from "@/lib/utils/domain";
import { generateAndPersistFallbackLogo } from "@/lib/logos/generateAndPersistFallbackLogo";
import pMap from "p-map";

export const runtime = "nodejs";

const DEFAULT_BATCH_SIZE = 25;
const DEFAULT_TIME_BUDGET_MS = 240000; // 4 minutes
const DEFAULT_CONCURRENCY = 5;

/**
 * Parse and validate query parameters
 */
function parseQueryParams(url: URL): {
  ids: string[] | null;
  names: string[] | null;
  backfillNulls: boolean;
  limit: number;
  concurrency: number;
  budgetMs: number;
} {
  const idsParam = url.searchParams.get('ids');
  const namesParam = url.searchParams.get('names');
  const backfillNullsParam = url.searchParams.get('backfillNulls');
  const limitRaw = url.searchParams.get('limit');
  const concurrencyRaw = url.searchParams.get('concurrency');
  const budgetMsRaw = url.searchParams.get('budgetMs');

  // Parse ids
  const ids = idsParam
    ? idsParam.split(',').map(id => id.trim()).filter(id => id.length > 0)
    : null;

  // Parse names
  const names = namesParam
    ? namesParam.split(',').map(name => name.trim()).filter(name => name.length > 0)
    : null;

  // Parse backfillNulls: if 'true' or '1', automatically select companies with null logo_url
  const backfillNulls = backfillNullsParam === 'true' || backfillNullsParam === '1';

  // Parse limit: [1..500] (increased for backfill operations)
  let limit = DEFAULT_BATCH_SIZE;
  if (limitRaw) {
    const parsed = parseInt(limitRaw, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= 500) {
      limit = parsed;
    }
  }

  // Parse concurrency: [1..10]
  let concurrency = DEFAULT_CONCURRENCY;
  if (concurrencyRaw) {
    const parsed = parseInt(concurrencyRaw, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= 10) {
      concurrency = parsed;
    }
  }

  // Parse budgetMs: [30_000..240_000]
  let budgetMs = DEFAULT_TIME_BUDGET_MS;
  if (budgetMsRaw) {
    const parsed = parseInt(budgetMsRaw, 10);
    if (!isNaN(parsed) && parsed >= 30000 && parsed <= 240000) {
      budgetMs = parsed;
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

/**
 * Re-parse domain for a company
 * Priority: existing domain -> inferHostFromName -> company URLs -> job URLs
 */
async function reparseDomain(
  company: Company,
  supabase: ReturnType<typeof createClient>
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
      for (const job of jobs) {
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
  supabase: ReturnType<typeof createClient>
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
      const logoUrl = jobs[0].company_logo;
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
  supabase: ReturnType<typeof createClient>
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
      logo_checked_at: checkedAt,
      updated_at: checkedAt,
    };

    if (newLogo) {
      // Logo found (remotive/google/generated) - update with new logo
      updateData.logo_url = newLogo;
      updateData.logo_status = 'ok';
      // Ensure logo_source matches the provider
      if (finalSource === 'fallback') {
        updateData.logo_source = 'generated';
      } else {
        updateData.logo_source = finalSource;
      }
    } else {
      // No logo found and fallback generation also failed - mark as failed
      updateData.logo_status = 'failed';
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

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/retry-company-logos";
  const startedAt = Date.now();

  // Parse query parameters
  const url = new URL(request.url);
  const { ids, names, backfillNulls, limit, concurrency, budgetMs } = parseQueryParams(url);

  // Validate: must have either ids, names, or backfillNulls
  if (!ids && !names && !backfillNulls) {
    return new Response(
      JSON.stringify({ ok: false, error: 'Must provide either ids, names, or backfillNulls=true parameter' }),
      { status: 400, headers: { "content-type": "application/json" } }
    );
  }

  await logCronToDiscord({
    route,
    status: "START",
    meta: { ids: ids?.length, names: names?.length, backfillNulls, limit, concurrency, budgetMs },
  });

  try {
    const supabase = createClient();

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
          },
        });

        return new Response(
          JSON.stringify({ ok: true, processed: 0, message: 'All companies already have logos!' }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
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
            },
          });

          return new Response(
            JSON.stringify({ ok: true, processed: 0, message: 'No companies found for provided names' }),
            { status: 200, headers: { "content-type": "application/json" } }
          );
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
          },
        });

        return new Response(
          JSON.stringify({ ok: true, processed: 0, message: 'No companies found' }),
          { status: 200, headers: { "content-type": "application/json" } }
        );
      }

      companies = fetchedCompanies;
    }

    console.log(`[retry-logos] Processing ${companies.length} companies...`);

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

    // Send DONE notification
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
      },
    });

    return new Response(
      JSON.stringify({
        ok: true,
        processed,
        updated,
        remotiveOk,
        googleOk,
        fallbackGenerated,
        skipped,
        failed,
        durationMs,
      }),
      {
        status: 200,
        headers: { "content-type": "application/json" },
      }
    );
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: { durationMs },
    });

    console.error('[retry-logos] Error:', error);

    return new Response(
      JSON.stringify({
        ok: false,
        error: error?.message || "Unknown error",
        durationMs,
      }),
      {
        status: 500,
        headers: { "content-type": "application/json" },
      }
    );
  }
}
