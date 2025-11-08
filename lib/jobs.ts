import { createServerClient } from "@/lib/supabase/server";

// NOTE: For fast ILIKE search on title/company/location,
// run the pg_trgm + GIN index SQL in Supabase (see scripts/enrich-jobs.ts comments).

// Type definitions
export interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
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
}: GetJobsParams = {}): Promise<GetJobsResult> {
  try {
    const supabase = createServerClient();

    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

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
        created_at
      `,
        { count: "exact" }
      )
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
      .select("id, name, slug, domain");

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

