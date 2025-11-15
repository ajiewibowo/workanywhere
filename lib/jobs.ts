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
}

interface JobRow {
  id: string;
  title: string;
  company: string;
  company_id: string | null;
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
}

export interface Job extends JobRow {
  companies: Company | null;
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
}

export interface GetJobsResult {
  jobs: Job[];
  count: number;
}

export async function getJobs({
  searchQuery,
  page = 1,
  employmentType,
  skill,
  atsOnly = false,
  includeOlder = false,
}: GetJobsParams = {}): Promise<GetJobsResult> {
  try {
    const supabase = createServerClient();

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    // Calculate cutoff dates for filtering old jobs
    const now = new Date();
    const cutoffAggregator = subDays(now, 90); // 3 months for aggregator jobs
    const cutoffAts = subDays(now, 180); // 6 months for ATS jobs

    // Fetch jobs with pagination
    let query = supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        company,
        company_id,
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
        source_posted_at
      `,
        { count: "exact" }
      )
      // Always exclude duplicates by default (handle nulls as false)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

    // Filter out old jobs unless includeOlder is true
    if (!includeOlder) {
      query = query.or(
        [
          `is_ats.eq.true,source_posted_at.gte.${cutoffAts.toISOString()}`,
          `is_ats.eq.true,posted_at.gte.${cutoffAts.toISOString()}`,
          `is_ats.eq.false,source_posted_at.gte.${cutoffAggregator.toISOString()}`,
          `is_ats.eq.false,posted_at.gte.${cutoffAggregator.toISOString()}`,
        ].join(",")
      );
    }

    query = query
      .order("posted_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .range(from, to);

    if (searchQuery) {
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

    const { data: jobRows, error, count } = await query;

    if (error) {
      console.error("Error fetching jobs:", error);
      return { jobs: [], count: 0 };
    }

    if (!jobRows || jobRows.length === 0) {
      return { jobs: [], count: count || 0 };
    }

    // Fetch all companies from the database
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("id, name, slug, domain, logo_url");

    if (companiesError) {
      console.error("Error fetching companies:", companiesError);
    }

    // Build ID-based lookup map (priority)
    const companiesById: Record<string, Company> = {};
    if (companies?.length) {
      companies.forEach((company) => {
        if (company.id) {
          companiesById[company.id] = company;
        }
      });
    }

    // Build name-based lookup map with normalized company names (fallback)
    const companiesByName: Record<string, Company> = {};
    if (companies?.length) {
      companies.forEach((company) => {
        if (company.name) {
          const normalizedName = normalizeCompanyName(company.name);
          companiesByName[normalizedName] = company;
        }
      });
    }

    // Match each job with its company
    // Priority: company_id match, then name-based match
    const jobs: Job[] = jobRows.map((job) => {
      let matchedCompany: Company | null = null;
      
      // First try company_id match (highest priority)
      if (job.company_id && companiesById[job.company_id]) {
        matchedCompany = companiesById[job.company_id];
      } else if (job.company) {
        // Fallback to name-based matching
        const normalizedJobCompany = normalizeCompanyName(job.company);
        matchedCompany = normalizedJobCompany
          ? companiesByName[normalizedJobCompany] ?? null
          : null;
      }

      return {
        ...job,
        companies: matchedCompany,
      };
    });

    return { jobs, count: count || 0 };
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return { jobs: [], count: 0 };
  }
}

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

    // Build query
    let query = supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        company,
        company_id,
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
        is_duplicate_of_ats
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
      console.error("Error fetching jobs by keywords:", error);
      return [];
    }

    if (!jobRows || jobRows.length === 0) {
      return [];
    }

    // Fetch companies for matching
    const { data: companies } = await supabase
      .from("companies")
      .select("id, name, slug, domain, logo_url");

    // Build company lookup maps
    const companiesById: Record<string, Company> = {};
    const companiesByName: Record<string, Company> = {};

    if (companies?.length) {
      companies.forEach((company) => {
        if (company.id) {
          companiesById[company.id] = company;
        }
        if (company.name) {
          const normalizedName = normalizeCompanyName(company.name);
          companiesByName[normalizedName] = company;
        }
      });
    }

    // Match jobs with companies
    const jobs: Job[] = jobRows.map((job) => {
      let matchedCompany: Company | null = null;

      // First try company_id match
      if (job.company_id && companiesById[job.company_id]) {
        matchedCompany = companiesById[job.company_id];
      } else if (job.company) {
        // Fallback to name-based matching
        const normalizedJobCompany = normalizeCompanyName(job.company);
        matchedCompany = normalizedJobCompany
          ? companiesByName[normalizedJobCompany] ?? null
          : null;
      }

      return {
        ...job,
        companies: matchedCompany,
      };
    });

    return jobs;
  } catch (error) {
    console.error("Error fetching jobs by keywords:", error);
    return [];
  }
}

