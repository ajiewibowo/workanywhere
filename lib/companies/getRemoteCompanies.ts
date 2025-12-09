import { createServerClient } from '@/lib/supabase/server';

/**
 * Type representing a row from the remote_companies_directory view
 */
export type RemoteCompany = {
  id: string;
  name: string;
  slug: string;
  website_url: string | null;
  domain: string | null;
  logo_url: string | null;
  remote_policy: string | null;
  industry: string | null;
  team_size: string | null;
  total_open_positions: number;
  remote_level: string | null;
  hiring_status: string | null;
  recent_job_count_7d: number | null;
  recent_job_count_30d: number | null;
  last_job_posted_at: string | null;
  actively_hiring: boolean;
};

export const PAGE_SIZE = 50;

export type GetRemoteCompaniesResult = {
  companies: RemoteCompany[];
  total: number;
  page: number;
  pageSize: number;
};

/**
 * Fetches remote companies from the remote_companies_directory view
 *
 * This view is the single source of truth for /companies page and includes:
 * - ALL remote-friendly companies (fully_remote, remote_first, remote_friendly, hybrid)
 * - Companies with ANY number of open positions (including 0)
 * - Companies in ALL hiring statuses (including paused)
 * - The view exposes an `actively_hiring` boolean column for optional filtering
 *
 * @param opts.page - Page number (default: 1)
 * @param opts.searchQuery - Optional search query to filter by company name or domain
 * @param opts.activeOnly - If true, only return companies with actively_hiring = true (default: false)
 * @returns Object containing companies array, total count, page number, and page size
 */
export async function getRemoteCompanies(opts: {
  page?: number;
  searchQuery?: string | null;
  activeOnly?: boolean;
  // Support generic params from callers that use `search` instead of `searchQuery`
  search?: string | null;
}): Promise<GetRemoteCompaniesResult> {
  const page = opts.page ?? 1;

  // Support both `searchQuery` and `search` field (defensive)
  const rawSearch =
    (typeof opts.searchQuery === "string" ? opts.searchQuery : null) ??
    (typeof opts.search === "string" ? opts.search : null) ??
    "";

  const searchQuery = rawSearch.trim();
  const activeOnly = opts.activeOnly ?? false;

  console.log("[getRemoteCompanies] searchQuery =", searchQuery);

  try {
    const supabase = createServerClient();

    // Calculate pagination range
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;

    // Build query on the remote_companies_directory view
    let query = supabase
      .from('remote_companies_directory')
      .select('*', { count: 'exact' })
      .neq('slug', 'unknown-company'); // Exclude internal fallback company

    // Only show companies with at least 1 open position
    // query = query.gt('total_open_positions', 0);

    // Apply "actively hiring" filter if requested
    if (activeOnly) {
      query = query.eq('actively_hiring', true);
    }

    // Apply search filter if provided
    // Search in company name, domain, and tagline (case-insensitive)
    if (searchQuery.length > 0) {
      query = query.or(
        `name.ilike.%${searchQuery}%,domain.ilike.%${searchQuery}%,slug.ilike.%${searchQuery}%`
      );
    }

    // Order by total_open_positions DESC (companies with most jobs first)
    // Then by name ASC as a stable fallback
    query = query
      .order('total_open_positions', { ascending: false })
      .order('name', { ascending: true });

    // Apply pagination
    query = query.range(from, to);

    // Execute query
    const { data, error, count } = await query;

    if (error) {
      console.error("[getRemoteCompanies] supabase error:", error);
    }

    console.log(
      "[getRemoteCompanies] result slugs for searchQuery =",
      searchQuery,
      "=>",
      (data ?? []).map((c) => c.slug)
    );

    if (error) {
      console.error('Error fetching remote companies from view:', error);
      return {
        companies: [],
        total: 0,
        page,
        pageSize: PAGE_SIZE,
      };
    }

    return {
      companies: (data as RemoteCompany[]) ?? [],
      total: count ?? 0,
      page,
      pageSize: PAGE_SIZE,
    };
  } catch (error) {
    console.error('Error in getRemoteCompanies:', error);
    return {
      companies: [],
      total: 0,
      page,
      pageSize: PAGE_SIZE,
    };
  }
}
