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
import { generateCompanySlug } from "../generateCompanySlug";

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

  // Generate canonical slug using the unified function
  // This treats dots as word separators (e.g., "Lemon.io" → "lemon-io")
  const canonicalSlug = generateCompanySlug(companyName);

  if (!canonicalSlug) {
    // If slug generation fails (shouldn't happen), fall back to Unknown Company
    const unknownId = await getUnknownCompanyId(supabase);
    return { company_id: unknownId, was_created: false };
  }

  // Build candidate slugs for backwards compatibility
  // Include both canonical slug (with dashes) and legacy slug (without dashes)
  const candidateSlugs: string[] = [];

  // 1. Canonical slug (e.g., "jetfuel-agency", "a-team", "algoverde-ai")
  candidateSlugs.push(canonicalSlug);

  // 2. Legacy slug without dashes (e.g., "jetfuelagency", "ateam", "algoverdeai")
  // This ensures backwards compatibility with old data
  const legacySlug = canonicalSlug.replace(/-/g, "");
  if (legacySlug !== canonicalSlug && legacySlug.length > 0) {
    candidateSlugs.push(legacySlug);
  }

  // 3. Job company slug if provided by aggregator (optional)
  if (jobData.company_slug && jobData.company_slug.trim()) {
    const jobSlug = jobData.company_slug.trim();
    if (!candidateSlugs.includes(jobSlug)) {
      candidateSlugs.push(jobSlug);
    }
  }

  // Query database for existing companies using ALL candidate slugs at once
  // This is more efficient than querying one by one
  const { data: existingCompanies, error: lookupError } = await supabase
    .from("companies")
    .select("id, slug")
    .in("slug", candidateSlugs);

  if (lookupError) {
    console.error(
      `[ensureCompanyForJob] Error looking up company by slugs ${JSON.stringify(candidateSlugs)}:`,
      lookupError.message
    );
    // Continue to create new company if lookup fails
  }

  if (existingCompanies && existingCompanies.length > 0) {
    // Company found! Prefer canonical slug if multiple matches exist
    const preferredCompany =
      existingCompanies.find((c) => c.slug === canonicalSlug) ||
      existingCompanies[0];

    return { company_id: preferredCompany.id, was_created: false };
  }

  // No existing company found with any candidate slug → create new company
  // Always use canonical slug for new companies (e.g., "jetfuel-agency", "a-team")
  const companyPayload: any = {
    name: companyName,
    slug: canonicalSlug,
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
      const { data: retryCompanies, error: retryError } = await supabase
        .from("companies")
        .select("id, slug")
        .in("slug", candidateSlugs);

      if (!retryError && retryCompanies && retryCompanies.length > 0) {
        // Prefer canonical slug if it exists, otherwise use any match
        const retryCompany =
          retryCompanies.find((c) => c.slug === canonicalSlug) ||
          retryCompanies[0];

        return { company_id: retryCompany.id, was_created: false };
      }

      console.error(
        `[ensureCompanyForJob] Duplicate slug "${canonicalSlug}" but couldn't fetch after retry with any candidate`
      );
      // Fall back to Unknown Company
      const unknownId = await getUnknownCompanyId(supabase);
      return { company_id: unknownId, was_created: false };
    }

    // Other insert errors
    console.error(
      `[ensureCompanyForJob] Failed to create company "${companyName}" (slug: ${canonicalSlug}):`,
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
    `✨ Created new company: "${companyName}" (slug: ${canonicalSlug}, id: ${newCompany.id})`
  );
  return { company_id: newCompany.id, was_created: true };
}
