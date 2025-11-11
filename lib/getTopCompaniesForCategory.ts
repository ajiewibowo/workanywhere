import { createServerClient } from "@/lib/supabase/server";
import type { RemoteJobsConfigItem } from "@/lib/remoteJobsConfig";

export interface TopCompany {
  id: string;
  name: string;
  slug: string;
  logo_url: string | null;
  domain: string | null;
  tagline: string | null;
  description: string | null;
  jobsInCategory: number;
}

/**
 * Get top companies hiring for a given category/slug
 * Uses the same filter logic as the category page job query
 */
export async function getTopCompaniesForCategory(
  config: RemoteJobsConfigItem,
  limit: number = 6
): Promise<TopCompany[]> {
  const supabase = createServerClient();

  // Build filters based on config keywords (same as category page)
  const titleFilters = config.keywords.map(
    (keyword) => `title.ilike.%${keyword}%`
  );
  const skillsFilters = config.keywords.map(
    (keyword) => `skills.cs.{${keyword}}`
  );
  const allFilters = [...titleFilters, ...skillsFilters];

  // Query jobs matching the category filters
  // Only include jobs with company_id and exclude duplicates
  let jobsQuery = supabase
    .from("jobs")
    .select("id, company_id")
    .not("slug", "is", null)
    .not("company_id", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

  // Apply keyword filters
  if (allFilters.length > 0) {
    jobsQuery = jobsQuery.or(allFilters.join(","));
  }

  const { data: jobRows, error: jobsError } = await jobsQuery;

  if (jobsError) {
    console.error(
      `[getTopCompaniesForCategory] Error fetching jobs for ${config.slug}:`,
      jobsError
    );
    return [];
  }

  if (!jobRows || jobRows.length === 0) {
    return [];
  }

  // Group jobs by company_id and count
  const companyJobCounts: Record<string, number> = {};
  for (const job of jobRows) {
    if (job.company_id) {
      companyJobCounts[job.company_id] =
        (companyJobCounts[job.company_id] || 0) + 1;
    }
  }

  // Get top company IDs by job count
  const topCompanyIds = Object.entries(companyJobCounts)
    .sort(([, countA], [, countB]) => countB - countA) // Sort by count descending
    .slice(0, limit)
    .map(([companyId]) => companyId);

  if (topCompanyIds.length === 0) {
    return [];
  }

  // Fetch company details for top companies
  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url, domain, tagline, description")
    .in("id", topCompanyIds);

  if (companiesError) {
    console.error(
      `[getTopCompaniesForCategory] Error fetching companies:`,
      companiesError
    );
    return [];
  }

  if (!companies || companies.length === 0) {
    return [];
  }

  // Map companies with job counts and sort
  const topCompanies: TopCompany[] = companies
    .map((company) => ({
      id: company.id,
      name: company.name,
      slug: company.slug,
      logo_url: company.logo_url,
      domain: company.domain,
      tagline: company.tagline,
      description: company.description,
      jobsInCategory: companyJobCounts[company.id] || 0,
    }))
    .sort((a, b) => {
      // Sort by job count descending, then by name ascending
      if (b.jobsInCategory !== a.jobsInCategory) {
        return b.jobsInCategory - a.jobsInCategory;
      }
      return a.name.localeCompare(b.name);
    });

  return topCompanies;
}

