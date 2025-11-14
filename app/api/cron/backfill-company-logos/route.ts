// app/api/cron/backfill-company-logos/route.ts
// One-off backfill route to enrich company logos using logo.dev
// - Processes companies with empty/missing logo_url in batches of 25
// - Respects 240s time budget
// - Self-chains with cursor if more rows remain
// - Sends Discord START and DONE notifications

import { createClient } from "@/lib/supabase/server-admin";
import { isAuthorized } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";
import { getCompanyLogoUrl, shouldUpdateLogo, normalizeDomain, getLogoSource } from "@/lib/media/logo";
import pMap from "p-map";

export const runtime = "nodejs";

const DEFAULT_BATCH_SIZE = 25;
const DEFAULT_TIME_BUDGET_MS = 240000; // 4 minutes
const DEFAULT_CONCURRENCY = 5; // Process 5 companies in parallel

/**
 * Parse and validate query parameters with sane bounds
 */
function parseQueryParams(url: URL): {
  limit: number;
  concurrency: number;
  budgetMs: number;
} {
  const limitRaw = url.searchParams.get('limit');
  const concurrencyRaw = url.searchParams.get('concurrency');
  const budgetMsRaw = url.searchParams.get('budgetMs');

  // Parse limit: [1..100]
  let limit = DEFAULT_BATCH_SIZE;
  if (limitRaw) {
    const parsed = parseInt(limitRaw, 10);
    if (!isNaN(parsed) && parsed >= 1 && parsed <= 100) {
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

  return { limit, concurrency, budgetMs };
}

type Company = {
  id: string;
  name: string;
  domain: string | null;
  logo_url: string | null;
  updated_at: string;
};

type ProcessResult = {
  companyId: string;
  companyName: string;
  domain: string;
  success: boolean;
  logoUrl: string | null;
  source: 'logo.dev' | 'google' | 'duckduckgo' | 'none';
  previousSource: 'logo.dev' | 'google' | 'duckduckgo' | 'none';
  error?: string;
};

/**
 * Validate domain for logo enrichment
 * Skip if domain contains whitespace or has no letters
 */
function isValidDomain(domain: string | null | undefined): boolean {
  if (!domain || domain.trim() === '') return false;

  // Skip if contains whitespace
  if (/\s/.test(domain)) return false;

  // Skip if no letters (must have at least one alphabetic character)
  if (!/[a-zA-Z]/.test(domain)) return false;

  // Try to normalize - if it fails, domain is invalid
  const normalized = normalizeDomain(domain);
  return normalized !== null;
}

/**
 * Process a single company logo enrichment
 */
async function processCompanyLogo(
  company: Company,
  supabase: ReturnType<typeof createClient>
): Promise<ProcessResult> {
  const previousSource = getLogoSource(company.logo_url);

  const result: ProcessResult = {
    companyId: company.id,
    companyName: company.name,
    domain: company.domain || '',
    success: false,
    logoUrl: null,
    source: 'none',
    previousSource,
  };

  try {
    // Validate domain
    if (!isValidDomain(company.domain)) {
      result.error = 'Invalid domain';
      return result;
    }

    // Fetch logo with current logo URL for upgrade logic
    const { url: logoUrl, source } = await getCompanyLogoUrl(company.domain!, company.logo_url);
    result.source = source;

    if (!logoUrl) {
      result.error = 'No logo found';
      return result;
    }

    // Check if we should update (idempotent, no-downgrade)
    if (!shouldUpdateLogo(company.logo_url, logoUrl)) {
      result.error = `skip(downgrade): current=${previousSource} new=${source}`;
      return result;
    }

    // Update company logo_url
    const { error: updateError } = await supabase
      .from('companies')
      .update({ logo_url: logoUrl })
      .eq('id', company.id)
      .neq('logo_url', logoUrl); // Idempotent: only update if different

    if (updateError) {
      result.error = updateError.message;
      return result;
    }

    result.success = true;
    result.logoUrl = logoUrl;
    return result;
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
    return result;
  }
}

/**
 * Self-chaining function to continue backfill
 */
async function chainNextBatch(
  cursor: string | null,
  request: Request,
  limit: number,
  concurrency: number,
  budgetMs: number
): Promise<void> {
  const url = new URL(request.url);
  if (cursor) {
    url.searchParams.set('cursor', cursor);
  }
  // Preserve parameters for subsequent batches
  url.searchParams.set('limit', limit.toString());
  url.searchParams.set('concurrency', concurrency.toString());
  url.searchParams.set('budgetMs', budgetMs.toString());

  // Don't await - fire and forget
  fetch(url.toString(), {
    method: 'GET',
    headers: request.headers,
  }).catch((err) => {
    console.error('[backfill-logos] Failed to chain next batch:', err);
  });
}

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/backfill-company-logos";
  const startedAt = Date.now();

  // Parse query parameters
  const url = new URL(request.url);
  const cursor = url.searchParams.get('cursor');
  const { limit, concurrency, budgetMs } = parseQueryParams(url);

  await logCronToDiscord({ route, status: "START", meta: { cursor, limit, concurrency, budgetMs } });

  try {
    const supabase = createClient();

    // Query candidates: companies with empty/missing logo_url
    let query = supabase
      .from('companies')
      .select('id, name, domain, logo_url, updated_at')
      .or('logo_url.is.null,logo_url.eq.""')
      .not('domain', 'is', null)
      .neq('domain', '')
      .order('updated_at', { ascending: true })
      .limit(limit);

    // Apply cursor if provided
    if (cursor) {
      query = query.gt('updated_at', cursor);
    }

    const { data: companies, error: fetchError } = await query;

    if (fetchError) {
      throw new Error(`Failed to fetch companies: ${fetchError.message}`);
    }

    if (!companies || companies.length === 0) {
      const durationMs = Date.now() - startedAt;
      await logCronToDiscord({
        route,
        status: "DONE",
        meta: {
          processed: 0,
          updated: 0,
          skipped: 0,
          hadMore: false,
          remaining: 0,
          nextCursor: null,
          durationMs,
          message: '🏁 No more companies to process',
        },
      });

      return new Response(JSON.stringify({ ok: true, processed: 0, remaining: 0, message: 'No companies to process' }), {
        status: 200,
        headers: { "content-type": "application/json" },
      });
    }

    console.log(`[backfill-logos] Processing ${companies.length} companies...`);

    // Process companies in parallel with limited concurrency
    const results = await pMap(
      companies,
      (company) => processCompanyLogo(company, supabase),
      { concurrency }
    );

    // Calculate summary
    const processed = results.length;
    const updated = results.filter(r => r.success).length;
    const skippedDowngrade = results.filter(r => !r.success && r.error?.startsWith('skip(downgrade)')).length;
    const skipped = processed - updated;
    const failed = results.filter(r => !r.success && r.error && !r.error.startsWith('skip(downgrade)') && r.error !== 'No logo found' && r.error !== 'Invalid domain');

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
    failed.forEach(r => {
      console.warn(`⚠️  Failed: ${r.companyName} (${r.domain}): ${r.error}`);
    });

    const durationMs = Date.now() - startedAt;

    // Count remaining eligible companies for this batch's cursor
    let remaining = 0;
    if (companies.length > 0) {
      const lastCursor = companies[companies.length - 1].updated_at;
      const { count } = await supabase
        .from('companies')
        .select('*', { count: 'exact', head: true })
        .or('logo_url.is.null,logo_url.eq.""')
        .not('domain', 'is', null)
        .neq('domain', '')
        .gt('updated_at', lastCursor);
      remaining = count || 0;
    }

    // Check if we should continue (more rows exist and we're within time budget)
    const hadMore = companies.length === limit;
    const shouldContinue = hadMore && durationMs < budgetMs;
    const nextCursor = shouldContinue && companies.length > 0
      ? companies[companies.length - 1].updated_at
      : null;

    // Send DONE notification
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        processed,
        updated,
        skipped,
        failed: failed.length,
        hadMore,
        remaining,
        nextCursor,
        durationMs,
        willChain: shouldContinue,
      },
    });

    // Self-chain if needed
    if (shouldContinue && nextCursor) {
      console.log(`[backfill-logos] Chaining to next batch (cursor: ${nextCursor})...`);
      await chainNextBatch(nextCursor, request, limit, concurrency, budgetMs);
    }

    return new Response(
      JSON.stringify({
        ok: true,
        processed,
        updated,
        skipped,
        failed: failed.length,
        hadMore,
        remaining,
        nextCursor,
        durationMs,
        chained: shouldContinue,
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

    console.error('[backfill-logos] Error:', error);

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
