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
 * DEPRECATED: Legacy ATS dashboard based on companies.ats_provider.
 * Use getUnifiedAtsDashboardData() instead.
 * 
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

// ============================================================================
// Unified ATS Dashboard (based on ats_companies)
// ============================================================================

export interface UnifiedAtsCompanyRow {
  id: string;
  ats_type: string;
  company_name: string;
  company_domain: string | null;
  is_active: boolean;
  health_status: string | null;
  supabase_company_id: string | null;
  ashby_confidence: string | null;
  ashby_n_jobs: number | null;
  total_jobs: number; // count of ATS jobs from jobs table
  last_synced_at: string | null; // ISO string from timestamptz
  last_sync_jobs_count: number | null;
  last_sync_error: string | null;
}

export interface UnifiedAtsSummaryByType {
  ats_type: string;
  total_companies: number;
  active_companies: number;
  ok_companies: number;
  error_companies: number;
  pending_companies: number;
  total_jobs: number;
}

export interface UnifiedAtsDashboardData {
  companies: UnifiedAtsCompanyRow[];
  summaryByType: UnifiedAtsSummaryByType[];
}

/**
 * Fetches unified ATS dashboard data based on ats_companies table.
 * 
 * This is the primary source of truth for ATS companies in the unified pipeline.
 * It aggregates job counts from the jobs table where:
 * - jobs.source = ats_companies.ats_type
 * - jobs.company_id = ats_companies.supabase_company_id
 * - jobs.is_ats = true
 */
export async function getUnifiedAtsDashboardData(): Promise<UnifiedAtsDashboardData> {
  const supabase = createServerClient();

  // Fetch all ATS companies
  const { data: atsCompanies, error: companiesError } = await supabase
    .from("ats_companies")
    .select(
      "id, ats_type, company_name, company_domain, is_active, health_status, supabase_company_id, ashby_confidence, ashby_n_jobs, last_synced_at, last_sync_jobs_count, last_sync_error"
    )
    .order("ats_type", { ascending: true })
    .order("company_name", { ascending: true });

  if (companiesError) {
    console.error("Error fetching ATS companies:", companiesError);
    return { companies: [], summaryByType: [] };
  }

  if (!atsCompanies || atsCompanies.length === 0) {
    return { companies: [], summaryByType: [] };
  }

  // Get all unique supabase_company_ids and ats_types for job queries
  const companyIds = atsCompanies
    .map((c) => c.supabase_company_id)
    .filter((id): id is string => id !== null);
  const atsTypes = Array.from(new Set(atsCompanies.map((c) => c.ats_type)));

  // Fetch jobs for these companies with ATS filtering
  // We need to match: jobs.source = ats_type AND jobs.company_id = supabase_company_id AND jobs.is_ats = true
  let jobs: Array<{ id: string; company_id: string; source: string }> | null = null;
  if (companyIds.length > 0 && atsTypes.length > 0) {
    const { data: jobsData, error: jobsError } = await supabase
      .from("jobs")
      .select("id, company_id, source")
      .in("company_id", companyIds)
      .in("source", atsTypes)
      .eq("is_ats", true);

    if (jobsError) {
      console.error("Error fetching jobs:", jobsError);
    } else {
      jobs = jobsData;
    }
  }

  // Build a map of (company_id, source) -> count
  const jobsByCompanyAndSource = new Map<string, number>();
  if (jobs) {
    jobs.forEach((job) => {
      if (!job.company_id || !job.source) return;
      const key = `${job.company_id}:${job.source}`;
      jobsByCompanyAndSource.set(key, (jobsByCompanyAndSource.get(key) || 0) + 1);
    });
  }

  // Build company rows with job counts
  const companyRows: UnifiedAtsCompanyRow[] = atsCompanies.map((company) => {
    const jobCount =
      company.supabase_company_id && company.ats_type
        ? jobsByCompanyAndSource.get(
            `${company.supabase_company_id}:${company.ats_type}`
          ) || 0
        : 0;

    return {
      id: company.id,
      ats_type: company.ats_type,
      company_name: company.company_name,
      company_domain: company.company_domain || null,
      is_active: company.is_active,
      health_status: company.health_status || null,
      supabase_company_id: company.supabase_company_id || null,
      ashby_confidence: company.ashby_confidence || null,
      ashby_n_jobs: company.ashby_n_jobs || null,
      total_jobs: jobCount,
      last_synced_at: company.last_synced_at || null,
      last_sync_jobs_count: company.last_sync_jobs_count || null,
      last_sync_error: company.last_sync_error || null,
    };
  });

  // Build summary by ATS type
  const summaryMap = new Map<string, UnifiedAtsSummaryByType>();

  companyRows.forEach((row) => {
    const existing = summaryMap.get(row.ats_type) || {
      ats_type: row.ats_type,
      total_companies: 0,
      active_companies: 0,
      ok_companies: 0,
      error_companies: 0,
      pending_companies: 0,
      total_jobs: 0,
    };

    existing.total_companies += 1;
    if (row.is_active) {
      existing.active_companies += 1;
    }
    if (row.health_status === "ok") {
      existing.ok_companies += 1;
    } else if (row.health_status === "error") {
      existing.error_companies += 1;
    } else {
      existing.pending_companies += 1;
    }
    existing.total_jobs += row.total_jobs;

    summaryMap.set(row.ats_type, existing);
  });

  const summaryByType = Array.from(summaryMap.values()).sort((a, b) =>
    a.ats_type.localeCompare(b.ats_type)
  );

  // Sort companies by last_synced_at DESC (nulls at bottom)
  const companiesSorted = [...companyRows].sort((a, b) => {
    if (!a.last_synced_at && !b.last_synced_at) return 0;
    if (!a.last_synced_at) return 1; // a null -> put at bottom
    if (!b.last_synced_at) return -1; // b null -> put at bottom

    const aTime = new Date(a.last_synced_at).getTime();
    const bTime = new Date(b.last_synced_at).getTime();

    return bTime - aTime; // newest at top
  });

  return {
    companies: companiesSorted,
    summaryByType,
  };
}

