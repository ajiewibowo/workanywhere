// lib/logos/processCompanyLogoBatch.ts
// Batch processing helper for company logos
// Extracted from retry-company-logos route for reuse in auto-loop

import { createClient } from "@/lib/supabase/server-admin";
import { getLogoSource, type LogoSource, isManualLogo } from "@/lib/media/logo";
import { parseHost } from "@/lib/utils/domain";
import pMap from "p-map";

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
  category: 'updated' | 'fallback' | 'blocked' | 'failed' | 'skipped';
  provider?: 'remotive' | 'google' | 'generated';
};

/**
 * Extract domain from a URL string
 * Uses parseHost for consistent normalization (eTLD+1 extraction, www removal, etc.)
 */
function getDomainFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    return parseHost(url) ?? null;
  } catch {
    return null;
  }
}

/**
 * Process a single company logo recheck
 * Simplified: Use Google favicon API directly for companies with domain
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
    category: 'failed',
  };

  try {
    // Validate domain exists (should already be filtered by query, but double-check)
    if (!company.domain || company.domain.trim() === '') {
      result.error = 'skip(no-domain): domain is required';
      result.category = 'failed';
      return result;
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
      result.category = 'blocked';
      return result;
    }

    result.domain = validatedDomain;

    // CRITICAL: Never overwrite manual logos (Supabase Storage or any non-fallback URL)
    if (isManualLogo(company.logo_url)) {
      result.error = 'skip(manual-logo): company has manual logo (protected)';
      result.category = 'skipped';
      return result;
    }

    // Build Google favicon URL
    const faviconUrl = `https://www.google.com/s2/favicons?domain=${validatedDomain}&sz=128`;

    // Update company with Google favicon
    const checkedAt = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('companies')
      .update({
        logo_url: faviconUrl,
        logo_source: 'google-favicon',
        logo_status: 'ok',
        logo_checked_at: checkedAt,
        updated_at: checkedAt,
      })
      .eq('id', company.id);

    if (updateError) {
      console.error(`[logo-fix] Failed to update ${company.name} (${company.id}): ${updateError.message}`);
      result.error = updateError.message;
      result.category = 'failed';
      return result;
    }

    console.log(`[logo-fix] Updated ${company.name} (${company.id}) with Google favicon`);
    result.success = true;
    result.logoUrl = faviconUrl;
    result.source = 'google';
    result.provider = 'google';
    result.category = 'updated';
    return result;
  } catch (error) {
    console.error(`[logo-fix] Error processing ${company.name} (${company.id}):`, error instanceof Error ? error.message : String(error));
    result.error = error instanceof Error ? error.message : String(error);
    result.category = 'failed';
    return result;
  }
}

export type BatchProcessResult = {
  processed: number;
  updated: number;
  remotiveOk: number;
  googleOk: number;
  fallback: number;
  blocked: number;
  failed: number;
  skipped: number;
};

/**
 * Process a batch of companies for logo updates
 * @param limit - Maximum number of companies to process
 * @param workerId - Optional worker identifier for logging
 * @returns Summary of processing results
 */
export async function processCompanyLogoBatch(
  limit: number,
  workerId?: number
): Promise<BatchProcessResult> {
  const supabase = createClient();

  // Fetch companies that need logo fixing:
  // - Only companies with domain IS NOT NULL
  // - Include if: logo_url IS NULL, logo_url = '', logo_source IS NULL, logo_source = 'generated',
  //   logo_url ILIKE 'data:image/svg+xml;base64,%', logo_url ILIKE 'https://remotive.com/%',
  //   logo_status = 'no-domain', or logo_source = 'google' (for domain mismatch detection)
  // - Order by logo_checked_at ASC NULLS FIRST
  // Note: We fetch a broader set and filter in memory due to Supabase JS client limitations
  const { data: companies, error: fetchError } = await supabase
    .from('companies')
    .select('id, name, domain, logo_url, logo_source, logo_status, linkedin_url, careers_url, website_url')
    .not('domain', 'is', null)
    .or('logo_url.is.null,logo_source.is.null,logo_source.eq.generated,logo_status.eq.no-domain,logo_source.eq.google')
    .order('logo_checked_at', { ascending: true, nullsFirst: true })
    .limit(limit * 2); // Fetch more to account for filtering

  // Note: Supabase JS client doesn't support ILIKE in .or() or empty string equality easily
  // We filter all conditions in memory including: logo_url = '', ILIKE patterns

  if (fetchError) {
    console.error(`[worker-${workerId || 'unknown'}] Failed to fetch companies:`, fetchError.message);
    return {
      processed: 0,
      updated: 0,
      remotiveOk: 0,
      googleOk: 0,
      fallback: 0,
      blocked: 0,
      failed: 0,
      skipped: 0,
    };
  }

  if (!companies || companies.length === 0) {
    return {
      processed: 0,
      updated: 0,
      remotiveOk: 0,
      googleOk: 0,
      fallback: 0,
      blocked: 0,
      failed: 0,
      skipped: 0,
    };
  }

  // Filter companies in memory to match all batch criteria:
  // - logo_url IS NULL
  // - logo_url = ''
  // - logo_source IS NULL
  // - logo_source = 'generated'
  // - logo_url ILIKE 'data:image/svg+xml;base64,%'
  // - logo_url ILIKE 'https://remotive.com/%'
  // - logo_status = 'no-domain'
  // - logo_source = 'google' AND favicon domain ≠ company.domain (domain mismatch)
  const filteredCompanies = companies.filter((company) => {
    // 1) Selalu perbaiki status 'no-domain'
    if (company.logo_status === 'no-domain') {
      return true;
    }

    // 2) Source kosong atau generated → perlu diperbaiki
    if (!company.logo_source || company.logo_source === 'generated') {
      return true;
    }

    // 3) logo_url kosong → perlu diperbaiki
    if (!company.logo_url || company.logo_url === '') {
      return true;
    }

    // 4) Data URL / remotive.com → perlu diperbaiki
    const logoUrlLower = company.logo_url.toLowerCase();
    if (
      logoUrlLower.startsWith('data:image/svg+xml;base64,') ||
      logoUrlLower.includes('remotive.com')
    ) {
      return true;
    }

    // 5) Favicon-domain mismatch → contoh: domain=0x.org tapi favicon xinhuanet.com
    if (company.domain && company.logo_url && company.logo_source === 'google') {
      const faviconDomain = getDomainFromUrl(company.logo_url);
      const companyDomain = parseHost(company.domain) ?? company.domain.toLowerCase().replace(/^www\./, '');
      if (faviconDomain && faviconDomain !== companyDomain) {
        console.log(
          `[logo-fix] domain mismatch detected for ${company.name} (${company.id}): company.domain=${companyDomain}, faviconDomain=${faviconDomain}`
        );
        return true;
      }
    }

    return false;
  }).slice(0, limit); // Limit to requested batch size

  // Process filtered companies in parallel with limited concurrency
  const results = await pMap(
    filteredCompanies,
    (company) => processCompanyLogoRecheck(company, supabase),
    { concurrency: 5 }
  );

  // Calculate summary
  const processed = results.length;
  const updated = results.filter(r => r.category === 'updated').length;
  const remotiveOk = results.filter(r => r.provider === 'remotive' && r.success).length;
  const googleOk = results.filter(r => r.provider === 'google' && r.success).length;
  const fallback = results.filter(r => r.category === 'fallback').length;
  const blocked = results.filter(r => r.category === 'blocked').length;
  const failed = results.filter(r => r.category === 'failed').length;
  const skipped = results.filter(r => r.category === 'skipped').length;

  // Log worker summary
  const workerLabel = workerId !== undefined ? `[worker-${workerId}]` : '[worker]';
  console.log(
    `${workerLabel} processed ${processed} | updated ${updated} | remotive ${remotiveOk} | google ${googleOk} | fallback ${fallback} | blocked ${blocked} | failed ${failed} | skipped ${skipped}`
  );

  return {
    processed,
    updated,
    remotiveOk,
    googleOk,
    fallback,
    blocked,
    failed,
    skipped,
  };
}

