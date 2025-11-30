import { cache } from "react";
import { createServerClient } from "@/lib/supabase/server";
import { subDays } from "date-fns";

// NOTE: For fast ILIKE search on title/company/location,
// run the pg_trgm + GIN index SQL in Supabase (see scripts/enrich-jobs.ts comments).

// Type definitions
export interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  logo_url: string | null;
  open_positions_count?: number | null;
  created_at?: string | null;
}

interface JobRow {
  id: string;
  title: string;
  company: string;
  company_name?: string | null;
  company_slug?: string | null;
  company_id: string | null;
  company_logo?: string | null;
  location: string;
  remote_type: string | null;
  employment_type: string | null;
  salary: string | null;
  description: string | null;
  job_summary: string | null;
  skills: string[] | null;
  slug: string | null;
  source: string;
  source_url: string;
  apply_url: string;
  posted_at: string;
  created_at: string;
  is_ats: boolean;
  is_duplicate_of_ats: boolean;
  ats_provider: string | null;
}

export interface Job extends JobRow {
  companies: Company | null;
  // Normalized fields from mapping
  company_name?: string | null;
  company_slug?: string | null;
  company_logo?: string | null;
}

// Constants
export const PAGE_SIZE = 50;

// Normalize company names for matching (case-insensitive, removes common suffixes like Inc, LLC, Ltd, etc.)
function normalizeCompanyName(name: string): string {
  return name
    .toLowerCase()
    .replace(/\s+(inc|llc|ltd|limited|co|corporation|corp)\.?$/gi, "")
    .trim();
}

export interface GetJobsParams {
  searchQuery?: string;
  page?: number;
  employmentType?: string;
  skill?: string;
  atsOnly?: boolean;
  includeOlder?: boolean;
  sort?: 'posted' | 'recent';
}

export interface GetJobsResult {
  jobs: Job[];
  count: number;
}

// OPTIMIZATION 5: Wrap getJobs with React cache() to deduplicate requests during SSR
// This prevents the same query from running multiple times in a single render
const getJobsInternal = async ({
  searchQuery,
  page = 1,
  employmentType,
  skill,
  atsOnly = false,
  includeOlder = false,
  sort = 'posted',
}: GetJobsParams = {}): Promise<GetJobsResult> => {
  console.time("[getJobs] Total execution time");

  try {
    const supabase = createServerClient();

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    // Calculate cutoff date for filtering old jobs (90 days for all jobs)
    // OPTIMIZATION: Use single cutoff instead of separate ATS/aggregator to simplify query
    const now = new Date();
    const cutoffDate = subDays(now, 90); // 3 months for all jobs

    console.time("[getJobs] Supabase query");

    // OPTIMIZATION 1: Use "planned" count instead of "exact" for homepage (page 1 without filters)
    // "exact" count scans entire table which causes timeouts on large datasets
    const useEstimatedCount = page === 1 && !searchQuery && !skill && !employmentType;
    const countOption = useEstimatedCount ? "planned" : "estimated";

    // Fetch jobs with pagination and company join
    let query = supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        company,
        company_id,
        company_logo,
        location,
        remote_type,
        employment_type,
        salary,
        description,
        job_summary,
        skills,
        slug,
        source,
        source_url,
        apply_url,
        posted_at,
        created_at,
        is_ats,
        is_duplicate_of_ats,
        source_posted_at,
        companies (
          id,
          name,
          slug,
          domain,
          logo_url,
          open_positions_count,
          created_at
        )
      `,
        { count: countOption }
      )
      // Always exclude duplicates by default (handle nulls as false)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

    // OPTIMIZATION 2: Simplified date filtering for better index usage
    // Instead of complex OR with 4 conditions, use simpler posted_at filter
    if (!includeOlder) {
      // Use posted_at as primary filter (should have index)
      query = query.gte("posted_at", cutoffDate.toISOString());
    }

    // OPTIMIZATION 3: Apply filters BEFORE ordering to reduce dataset
    if (searchQuery) {
      // ILIKE pattern matching - ensure pg_trgm GIN index exists for performance
      query = query.or(
        `title.ilike.%${searchQuery}%,company.ilike.%${searchQuery}%,location.ilike.%${searchQuery}%`
      );
    }

    if (employmentType) {
      query = query.eq("employment_type", employmentType);
    }

    if (skill) {
      // Filter by skill - use skills column (text[]) with contains
      const trimmed = skill.trim();
      if (trimmed) {
        query = query.contains("skills", [trimmed]);
      }
    }

    if (atsOnly) {
      // Filter to only ATS jobs
      query = query.eq("is_ats", true);
    }

    // Apply sorting based on sort parameter
    if (sort === 'posted') {
      query = query
        .order("posted_at", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });
    } else if (sort === 'recent') {
      query = query.order("created_at", { ascending: false });
    }

    // OPTIMIZATION 4: Apply range (LIMIT/OFFSET) - ensures we only fetch what we need
    query = query.range(from, to);

    const { data: jobRows, error, count } = await query;

    console.timeEnd("[getJobs] Supabase query");

    if (error) {
      console.error("[getJobs] Supabase error", error);
      if (process.env.NODE_ENV !== "production") {
        throw error;
      }
      return { jobs: [], count: 0 };
    }

    if (!jobRows || jobRows.length === 0) {
      console.timeEnd("[getJobs] Total execution time");
      return { jobs: [], count: count || 0 };
    }

    console.time("[getJobs] Data mapping");

    // Extract company from joined data (Supabase returns single object for one-to-many joins)
    const jobs: Job[] = jobRows.map((job: any) => {
      const company = job.companies ?? null;

      return {
        ...job,
        companies: company,
        // Populate derived fields from companies relation
        company_name: company?.name ?? job.company ?? null,
        company_slug: company?.slug ?? null,
        company_logo: job.company_logo ?? null,
      };
    });

    console.timeEnd("[getJobs] Data mapping");
    console.timeEnd("[getJobs] Total execution time");

    return { jobs, count: count || 0 };
  } catch (error) {
    console.error("Error fetching jobs:", error);
    console.timeEnd("[getJobs] Total execution time");
    return { jobs: [], count: 0 };
  }
};

// Export cached version to deduplicate requests during SSR
export const getJobs = cache(getJobsInternal);

/**
 * Get jobs filtered by keywords (searches in title and skills)
 * Useful for category/skill pages
 */
export async function getJobsByKeywords(
  keywords: string[],
  limit: number = 50
): Promise<Job[]> {
  try {
    const supabase = createServerClient();

    if (!keywords || keywords.length === 0) {
      return [];
    }

    // Build filters: search in title and skills array
    const titleFilters = keywords.map(
      (keyword) => `title.ilike.%${keyword}%`
    );
    const skillsFilters = keywords.map(
      (keyword) => `skills.cs.{${keyword}}`
    );

    // Combine all filters
    const allFilters = [...titleFilters, ...skillsFilters];

    // Build query with company join
    let query = supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        company,
        company_id,
        company_logo,
        location,
        remote_type,
        employment_type,
        salary,
        description,
        job_summary,
        skills,
        slug,
        source,
        source_url,
        apply_url,
        posted_at,
        created_at,
        is_ats,
        is_duplicate_of_ats,
        companies (
          id,
          name,
          slug,
          domain,
          logo_url,
          open_positions_count,
          created_at
        )
      `
      )
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

    // Apply keyword filters
    if (allFilters.length > 0) {
      query = query.or(allFilters.join(","));
    }

    // Order and limit
    query = query
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(limit);

    const { data: jobRows, error } = await query;

    if (error) {
      console.error("[getJobsByKeywords] Supabase error", error);
      if (process.env.NODE_ENV !== "production") {
        throw error;
      }
      return [];
    }

    if (!jobRows || jobRows.length === 0) {
      return [];
    }

    // Extract company from joined data (Supabase returns single object for one-to-many joins)
    const jobs: Job[] = jobRows.map((job: any) => {
      const company = job.companies ?? null;

      return {
        ...job,
        companies: company,
        // Populate derived fields from companies relation
        company_name: company?.name ?? job.company ?? null,
        company_slug: company?.slug ?? null,
        company_logo: job.company_logo ?? null,
      };
    });

    return jobs;
  } catch (error) {
    console.error("Error fetching jobs by keywords:", error);
    return [];
  }
}

/**
 * Get jobs filtered by category slug (uses categories array column)
 * Useful for category pages
 */
export async function getJobsByCategory(
  categorySlug: string,
  limit: number = 100
): Promise<{ jobs: Job[]; count: number }> {
  try {
    const supabase = createServerClient();

    // Build query with company join
    let query = supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        company,
        company_id,
        company_logo,
        location,
        remote_type,
        employment_type,
        salary,
        description,
        job_summary,
        skills,
        slug,
        source,
        source_url,
        apply_url,
        posted_at,
        created_at,
        is_ats,
        is_duplicate_of_ats,
        companies (
          id,
          name,
          slug,
          domain,
          logo_url,
          open_positions_count,
          created_at
        )
      `,
        { count: "exact" }
      )
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      // Filter by category using array containment
      .contains("categories", [categorySlug])
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(limit);

    const { data: jobRows, error, count } = await query;

    if (error) {
      console.error("[getJobsByCategory] Supabase error", error);
      if (process.env.NODE_ENV !== "production") {
        throw error;
      }
      return { jobs: [], count: 0 };
    }

    if (!jobRows || jobRows.length === 0) {
      return { jobs: [], count: count || 0 };
    }

    // Extract company from joined data (Supabase returns single object for one-to-many joins)
    const jobs: Job[] = jobRows.map((job: any) => {
      const company = job.companies ?? null;

      return {
        ...job,
        companies: company,
        // Populate derived fields from companies relation
        company_name: company?.name ?? job.company ?? null,
        company_slug: company?.slug ?? null,
        company_logo: job.company_logo ?? null,
      };
    });

    return { jobs, count: count || 0 };
  } catch (error) {
    console.error("Error fetching jobs by category:", error);
    return { jobs: [], count: 0 };
  }
}
