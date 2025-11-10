import { createServerClient } from "./supabase/server";

export interface AtsDashboardRow {
  company_id: string;
  company_name: string;
  ats_provider: string;
  ats_key: string;
  total_jobs: number;
  last_job_created_at: string | null;
}

/**
 * Fetches ATS dashboard data in "strict mode" - only counts jobs where
 * jobs.source matches the company's ats_provider.
 * 
 * This ensures that companies configured with a specific ATS provider
 * only show job counts and last sync dates for jobs fetched from that
 * specific provider (e.g., only 'ashby' jobs for Ashby companies).
 */
export async function getAtsDashboardRows(): Promise<AtsDashboardRow[]> {
  const supabase = createServerClient();

  // Fetch companies with ATS configured
  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select("id, name, ats_provider, ats_key")
    .not("ats_provider", "is", null)
    .not("ats_key", "is", null);

  if (companiesError) {
    console.error("Error fetching ATS companies:", companiesError);
    return [];
  }

  if (!companies || companies.length === 0) {
    return [];
  }

  const companyIds = companies.map((c) => c.id);

  // Fetch jobs for these companies (including source field for strict mode filtering)
  const { data: jobs, error: jobsError } = await supabase
    .from("jobs")
    .select("id, company_id, source, created_at")
    .in("company_id", companyIds);

  if (jobsError) {
    console.error("Error fetching jobs:", jobsError);
    return [];
  }

  // Build a map of company_id -> ats_provider for quick lookup
  const companyProviderMap = new Map<string, string>();
  companies.forEach((company) => {
    companyProviderMap.set(company.id, company.ats_provider);
  });

  // Aggregate jobs per company in strict mode: only count jobs where
  // job.source matches the company's ats_provider
  const jobsByCompany = new Map<
    string,
    { count: number; maxDate: string | null }
  >();

  if (jobs) {
    jobs.forEach((job) => {
      if (!job.company_id || !job.source) return;

      const companyProvider = companyProviderMap.get(job.company_id);
      if (!companyProvider) return;

      // Strict mode: only count jobs where source matches ats_provider
      if (job.source !== companyProvider) return;

      const existing =
        jobsByCompany.get(job.company_id) || { count: 0, maxDate: null };
      existing.count += 1;

      if (job.created_at) {
        if (!existing.maxDate || job.created_at > existing.maxDate) {
          existing.maxDate = job.created_at;
        }
      }

      jobsByCompany.set(job.company_id, existing);
    });
  }

  // Build result rows
  const rows: AtsDashboardRow[] = companies
    .map((company) => {
      const jobStats =
        jobsByCompany.get(company.id) || { count: 0, maxDate: null };

      return {
        company_id: company.id,
        company_name: company.name,
        ats_provider: company.ats_provider,
        ats_key: company.ats_key,
        total_jobs: jobStats.count,
        last_job_created_at: jobStats.maxDate,
      };
    })
    .sort((a, b) => {
      // Sort by ats_provider first, then by company name
      if (a.ats_provider !== b.ats_provider) {
        return a.ats_provider.localeCompare(b.ats_provider);
      }
      return a.company_name.localeCompare(b.company_name);
    });

  return rows;
}

