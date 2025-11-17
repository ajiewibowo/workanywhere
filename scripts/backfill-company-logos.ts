// scripts/backfill-company-logos.ts
// CLI script untuk backfill company logos
// Usage: tsx scripts/backfill-company-logos.ts [--limit=25] [--concurrency=5] [--budgetMs=240000] [--cursor=<timestamp>]

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@/lib/supabase/server-admin";
import { getCompanyLogoUrl, shouldUpdateLogo, normalizeDomain, getLogoSource, type LogoSource } from "@/lib/media/logo";
import pMap from "p-map";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

const DEFAULT_BATCH_SIZE = 25;
const DEFAULT_TIME_BUDGET_MS = 240000; // 4 minutes
const DEFAULT_CONCURRENCY = 5; // Process 5 companies in parallel

function parseArgs(): {
  limit: number;
  concurrency: number;
  budgetMs: number;
  cursor: string | null;
} {
  const args = process.argv.slice(2);
  let limit = DEFAULT_BATCH_SIZE;
  let concurrency = DEFAULT_CONCURRENCY;
  let budgetMs = DEFAULT_TIME_BUDGET_MS;
  let cursor: string | null = null;

  for (const arg of args) {
    if (arg.startsWith("--limit=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value >= 1 && value <= 100) {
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
    } else if (arg.startsWith("--cursor=")) {
      cursor = arg.split("=")[1];
    }
  }

  return { limit, concurrency, budgetMs, cursor };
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
  source: LogoSource;
  previousSource: LogoSource;
  error?: string;
};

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

    // Fetch logo with current logo URL for upgrade logic and company name for fallback
    const { url: logoUrl, source } = await getCompanyLogoUrl(company.domain!, company.logo_url, company.name);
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

async function main() {
  const jobName = "backfill-company-logos";
  const startedAt = Date.now();

  const { limit, concurrency, budgetMs, cursor } = parseArgs();

  console.log(`[${jobName}] Starting backfill company logos...`);
  console.log(`[${jobName}] Config: limit=${limit}, concurrency=${concurrency}, budgetMs=${budgetMs}ms, cursor=${cursor || 'none'}`);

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
      console.log(`[${jobName}] ✅ No more companies to process`);

      await sendCronDiscordLog({
        job: jobName,
        status: "success",
        stats: {
          duration: `${(durationMs / 1000).toFixed(1)}s`,
          processed: 0,
          updated: 0,
          skipped: 0,
          failed: 0,
          message: 'No more companies to process',
        },
      });

      return;
    }

    console.log(`[${jobName}] Processing ${companies.length} companies...`);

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

    // Print summary
    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    console.log(`[${jobName}]   Processed: ${processed}`);
    console.log(`[${jobName}]   Updated: ${updated}`);
    console.log(`[${jobName}]   Skipped: ${skipped}`);
    console.log(`[${jobName}]   Failed: ${failed.length}`);
    console.log(`[${jobName}]   Remaining: ${remaining}`);
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[${jobName}] ──────────────────────────────────────`);

    // Send Discord log using sendCronDiscordLog helper
    await sendCronDiscordLog({
      job: jobName,
      status: "success",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        processed,
        updated,
        skipped,
        failed: failed.length,
        remaining,
        willContinue: shouldContinue,
      },
    });

    if (shouldContinue && nextCursor) {
      console.log(`[${jobName}] ⚠️  More companies remain. Run again with --cursor=${nextCursor}`);
    }

    console.log(`[${jobName}] ✅ All steps completed successfully`);
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error(`[${jobName}] ❌ Error:`, error);

    // Send error to Discord
    await sendCronDiscordLog({
      job: jobName,
      status: "error",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[backfill-company-logos] ❌ Unhandled error:", err);
  process.exit(1);
});

