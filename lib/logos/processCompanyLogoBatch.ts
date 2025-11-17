// lib/logos/processCompanyLogoBatch.ts
// Batch processing helper for company logos
// Extracted from retry-company-logos route for reuse in auto-loop

import { createClient } from "@/lib/supabase/server-admin";
import { getCompanyLogoUrl, shouldUpdateLogo, getLogoSource, inferLogoSourceFromUrl, type LogoSource } from "@/lib/media/logo";
import { parseHost } from "@/lib/utils/domain";
import { generateAndPersistFallbackLogo } from "./generateAndPersistFallbackLogo";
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
    category: 'failed',
  };

  try {
    // Branch 1: Finalize companies that already have logo_url
    // If company has pending/failed/null status but already has logo_url, just finalize it
    if ((company.logo_status === 'pending' || company.logo_status === null || company.logo_status === 'failed') && company.logo_url) {
      const inferredSource = inferLogoSourceFromUrl(company.logo_url);
      
      const updates: {
        logo_status: string;
        logo_checked_at: string;
        logo_source?: string | null;
      } = {
        logo_status: 'ok',
        logo_checked_at: new Date().toISOString(),
      };

      // Set logo_source if not already set or if we can infer it
      if (!company.logo_source && inferredSource) {
        updates.logo_source = inferredSource;
      } else if (inferredSource) {
        // Update even if logo_source exists, to ensure consistency
        updates.logo_source = inferredSource;
      }

      // Update DB
      const { error: updateError } = await supabase
        .from('companies')
        .update(updates)
        .eq('id', company.id);

      if (updateError) {
        result.error = updateError.message;
        result.category = 'failed';
        return result;
      }

      // Update result counters
      result.success = true;
      result.logoUrl = company.logo_url;
      result.source = inferredSource === 'generated' ? 'fallback' : (inferredSource || 'none') as LogoSource;
      
      if (inferredSource === 'google') {
        result.provider = 'google';
        result.category = 'updated';
      } else if (inferredSource === 'remotive') {
        result.provider = 'remotive';
        result.category = 'updated';
      } else if (inferredSource === 'generated') {
        result.provider = 'generated';
        result.category = 'fallback';
      } else {
        // Unknown source but still ok
        result.category = 'updated';
      }

      return result;
    }

    // Branch 2: Process companies without logo_url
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
        result.provider = 'generated';
        result.category = 'fallback';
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
        result.category = 'failed';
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
      result.category = 'blocked';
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
    let finalProvider: 'remotive' | 'google' | 'generated' | undefined;

    // If all providers failed, generate and persist fallback SVG
    if (!newLogo && logoResult.source === 'none') {
      const fallbackResult = await generateAndPersistFallbackLogo({
        supabase,
        companyId: company.id,
        companyName: company.name,
      });

      if (fallbackResult.ok && fallbackResult.logoUrl) {
        newLogo = fallbackResult.logoUrl;
        finalSource = 'fallback';
        finalProvider = 'generated';
        result.source = 'fallback';
        result.provider = 'generated';
        // Fallback already persisted by generateAndPersistFallbackLogo, so we can return early
        // But we still need to check if we should update (no-downgrade rule)
        if (!currentLogo || shouldUpdateLogo(currentLogo, newLogo)) {
          result.success = true;
          result.logoUrl = newLogo;
          result.category = 'fallback';
          return result;
        } else {
          result.error = `skip(downgrade): current=${previousSource} new=generated`;
          result.category = 'skipped';
          return result;
        }
      }
    } else if (logoResult.source === 'fallback' && newLogo) {
      // getCompanyLogoUrl returned a fallback SVG - ensure it's persisted with logo_source = 'generated'
      // We need to persist it properly, so call generateAndPersistFallbackLogo to ensure consistency
      const fallbackResult = await generateAndPersistFallbackLogo({
        supabase,
        companyId: company.id,
        companyName: company.name,
      });

      if (fallbackResult.ok && fallbackResult.logoUrl) {
        newLogo = fallbackResult.logoUrl;
        finalSource = 'fallback';
        finalProvider = 'generated';
        result.source = 'fallback';
        result.provider = 'generated';
      } else {
        // If persistence fails, use the logo from getCompanyLogoUrl but mark as fallback
        finalProvider = 'generated';
        result.provider = 'generated';
      }
    } else {
      // Track provider type
      if (logoResult.source === 'remotive') {
        finalProvider = 'remotive';
      } else if (logoResult.source === 'google') {
        finalProvider = 'google';
      }
      result.provider = finalProvider;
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
      logo_source: finalSource === 'none' ? null : finalSource,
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
    // CRITICAL: Always finalize companies with pending/null status, even if logo doesn't change
    let shouldWrite = false;
    const needsFinalization = company.logo_status === 'pending' || company.logo_status === null || company.logo_status === 'failed';

    if (!currentLogo) {
      // Never had a logo → always write
      shouldWrite = true;
    } else if (newLogo) {
      // Already has logo → use no-downgrade rule
      if (shouldUpdateLogo(currentLogo, newLogo)) {
        shouldWrite = true;
      } else if (needsFinalization) {
        // Even if we can't upgrade, if status is pending, finalize it with current logo
        shouldWrite = true;
        // Don't change logo_url, just finalize status
        delete updateData.logo_url;
        // Infer source from current logo (override any new source since we're keeping current logo)
        if (currentLogo) {
          const inferredFromCurrent = inferLogoSourceFromUrl(currentLogo);
          if (inferredFromCurrent) {
            updateData.logo_source = inferredFromCurrent;
          } else {
            // If we can't infer, keep existing logo_source or set to null
            updateData.logo_source = company.logo_source || null;
          }
        } else {
          updateData.logo_source = company.logo_source || null;
        }
        updateData.logo_status = 'ok';
      }
    } else {
      // No new logo found, but we should still update status and checked_at
      // Always update if status is pending/null/failed
      if (needsFinalization) {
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
        result.category = 'failed';
        return result;
      }

      result.success = true;
      result.logoUrl = newLogo || currentLogo || null;
      
      // Categorize result
      if (result.source === 'fallback' || result.provider === 'generated') {
        result.category = 'fallback';
      } else {
        result.category = 'updated';
      }
      
      return result;
    } else {
      // Skip because of downgrade or no change needed
      // This should only happen if status is already 'ok' or 'blocked'
      if (newLogo) {
        result.error = `skip(downgrade): current=${previousSource} new=${result.source}`;
      } else {
        result.error = 'skip(no-change): status already up to date';
      }
      result.category = 'skipped';
      return result;
    }
  } catch (error) {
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

  // Fetch companies with pending/failed status (or null for backward compatibility)
  // Include companies with no domain - they will get fallback SVG
  // Skip: 'ok', 'blocked', 'no-domain' (but we'll process pending/failed/null)
  const { data: companies, error: fetchError } = await supabase
    .from('companies')
    .select('id, name, domain, logo_url, logo_source, logo_status, linkedin_url, careers_url, website_url')
    .or('logo_status.is.null,logo_status.eq.pending,logo_status.eq.failed')
    .order('created_at', { ascending: true })
    .limit(limit);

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

  // Process companies in parallel with limited concurrency
  const results = await pMap(
    companies,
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

