/**
 * ensureCompanyForJob - Ensures a company exists for a job and returns its ID
 *
 * This is the single source of truth for mapping jobs → companies.
 * Used by all scrapers (Remotive, RemoteOK, WWR, etc.) to avoid the "Unknown Company" issue.
 *
 * Logic:
 * 1. If company name is NULL/empty or literally "Unknown Company" → return Unknown Company fallback ID
 * 2. Otherwise, find or create a real company by slug
 * 3. Return the company_id to be assigned to the job
 */

import { SupabaseClient } from "@supabase/supabase-js";
import { makeSlug } from "../slug";

interface JobCompanyData {
  company: string | null;
  company_slug?: string | null;
  company_logo?: string | null;
  source?: string;
}

interface EnsureCompanyResult {
  company_id: string;
  was_created: boolean;
}

// Cache for Unknown Company ID (resolved once per process)
let UNKNOWN_COMPANY_ID_CACHE: string | null = null;

/**
 * Get the Unknown Company ID (cached for performance)
 */
async function getUnknownCompanyId(
  supabase: SupabaseClient
): Promise<string> {
  if (UNKNOWN_COMPANY_ID_CACHE) {
    return UNKNOWN_COMPANY_ID_CACHE;
  }

  const { data, error } = await supabase
    .from("companies")
    .select("id")
    .eq("slug", "unknown-company")
    .maybeSingle();

  if (error || !data) {
    throw new Error(
      `Failed to find Unknown Company fallback: ${error?.message ?? "not found"}`
    );
  }

  UNKNOWN_COMPANY_ID_CACHE = data.id;
  return data.id;
}

/**
 * Ensure a company exists for a job and return its ID
 *
 * @param supabase - Supabase client (with service role key for inserts)
 * @param jobData - Job data containing company info
 * @returns Promise<EnsureCompanyResult> - The company_id and whether it was newly created
 */
export async function ensureCompanyForJob(
  supabase: SupabaseClient,
  jobData: JobCompanyData
): Promise<EnsureCompanyResult> {
  const companyName = jobData.company?.trim() || null;

  // Case 1: No company name or explicitly "Unknown Company" → use fallback
  if (
    !companyName ||
    companyName.toLowerCase() === "unknown company"
  ) {
    const unknownId = await getUnknownCompanyId(supabase);
    return { company_id: unknownId, was_created: false };
  }

  // Case 2: Valid company name → find or create

  // Build candidate slugs to try both job.company_slug and a canonical slug from company name
  // to avoid duplicates when only hyphens differ (e.g., "leonardoai" vs "leonardo-ai")
  const candidateSlugs: string[] = [];

  // First candidate: job.company_slug if provided (from aggregator source)
  if (jobData.company_slug && jobData.company_slug.trim()) {
    candidateSlugs.push(jobData.company_slug.trim());
  }

  // Second candidate: canonical slug from company name using makeSlug
  // This uses the same slugify config as the rest of the app (with hyphens)
  const canonicalSlug = makeSlug(companyName);
  if (canonicalSlug && !candidateSlugs.includes(canonicalSlug)) {
    candidateSlugs.push(canonicalSlug);
  }

  if (candidateSlugs.length === 0) {
    // If slug generation fails (shouldn't happen), fall back to Unknown Company
    const unknownId = await getUnknownCompanyId(supabase);
    return { company_id: unknownId, was_created: false };
  }

  // Try to find existing company by any of the candidate slugs
  // This prevents creating duplicates like "leonardoai" when "leonardo-ai" already exists
  for (const slug of candidateSlugs) {
    const { data: existingCompany, error: lookupError } = await supabase
      .from("companies")
      .select("id")
      .eq("slug", slug)
      .maybeSingle();

    if (lookupError) {
      console.error(
        `[ensureCompanyForJob] Error looking up company by slug "${slug}":`,
        lookupError.message
      );
      // Continue trying other candidate slugs
      continue;
    }

    if (existingCompany) {
      // Company already exists - return it
      return { company_id: existingCompany.id, was_created: false };
    }
  }

  // No existing company found with any candidate slug → create new company
  // Priority order for the final slug when inserting:
  // 1. Canonical slug from name (with hyphens, e.g., "leonardo-ai")
  // 2. Fallback to job.company_slug (e.g., "leonardoai")
  const finalSlug = canonicalSlug || (jobData.company_slug?.trim() ?? makeSlug(companyName));

  if (!finalSlug) {
    console.error(
      `[ensureCompanyForJob] Could not generate slug for company "${companyName}"`
    );
    const unknownId = await getUnknownCompanyId(supabase);
    return { company_id: unknownId, was_created: false };
  }

  const companyPayload: any = {
    name: companyName,
    slug: finalSlug,
  };

  // If we have a logo URL from the job data, include it
  if (jobData.company_logo && jobData.company_logo.trim()) {
    companyPayload.logo_url = jobData.company_logo.trim();
  }

  const { data: newCompany, error: insertError } = await supabase
    .from("companies")
    .insert(companyPayload)
    .select("id")
    .single();

  if (insertError) {
    // Handle race condition: another process may have created this company
    if ((insertError as any).code === "23505") {
      // Duplicate key - re-fetch the company using ALL candidate slugs
      for (const slug of candidateSlugs) {
        const { data: retryCompany, error: retryError } = await supabase
          .from("companies")
          .select("id")
          .eq("slug", slug)
          .maybeSingle();

        if (!retryError && retryCompany) {
          return { company_id: retryCompany.id, was_created: false };
        }
      }

      console.error(
        `[ensureCompanyForJob] Duplicate slug "${finalSlug}" but couldn't fetch after retry with any candidate`
      );
      // Fall back to Unknown Company
      const unknownId = await getUnknownCompanyId(supabase);
      return { company_id: unknownId, was_created: false };
    }

    // Other insert errors
    console.error(
      `[ensureCompanyForJob] Failed to create company "${companyName}" (slug: ${finalSlug}):`,
      insertError.message
    );
    // Fall back to Unknown Company
    const unknownId = await getUnknownCompanyId(supabase);
    return { company_id: unknownId, was_created: false };
  }

  if (!newCompany) {
    console.error(
      `[ensureCompanyForJob] Insert succeeded but no company returned for "${companyName}"`
    );
    const unknownId = await getUnknownCompanyId(supabase);
    return { company_id: unknownId, was_created: false };
  }

  console.log(
    `✨ Created new company: "${companyName}" (slug: ${finalSlug}, id: ${newCompany.id})`
  );
  return { company_id: newCompany.id, was_created: true };
}
