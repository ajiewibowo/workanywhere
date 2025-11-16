import { createServerClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CompaniesList } from '../components/companies-list';
import { NewsletterSection } from '../components/newsletter-section';
import { buildPagination } from '@/lib/pagination';
import { buildCanonical } from '@/lib/seo';

export const metadata: Metadata = {
  title: "WorkAnywhere.pro – Companies That Hire Without Borders",
  description:
    "Discover remote-first companies hiring globally. Explore teams, cultures, and roles from employers who truly work anywhere.",
  alternates: {
    canonical: buildCanonical("/companies"),
  },
};

interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  logo_url: string | null;
  remote_policy: string | null;
  open_positions_count: number | null;
  industry: string | null;
  team_size: string | null;
}

const PAGE_SIZE = 50;

async function getCompanies(page: number = 1, search?: string): Promise<{ companies: Company[]; count: number }> {
  try {
    const supabase = createServerClient();
    
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    
    // Normalize search term: trim and prepare for case-insensitive search
    const searchTerm = search?.trim() || "";
    
    // Build query with LEFT JOIN to company_insights
    // Select company fields and insights fields
    let query = supabase
      .from('companies')
      .select(`
        id,
        name,
        slug,
        domain,
        logo_url,
        remote_policy,
        industry,
        team_size,
        company_insights (
          total_open_positions,
          last_job_posted_at,
          hiring_status
        )
      `, { count: 'exact' });
    
    // Apply search filter if search term exists (case-insensitive)
    if (searchTerm) {
      query = query.ilike('name', `%${searchTerm}%`);
    }
    
    // Note: PostgREST doesn't support ordering by foreign table columns directly
    // We need to fetch all matching companies, sort them in memory, then paginate
    // This ensures correct ordering across all pages
    // For better performance with large datasets, consider using an RPC function
    
    // Fetch all matching companies (we'll sort and paginate in memory)
    // Limit to a reasonable maximum to prevent memory issues
    const MAX_COMPANIES = 10000;
    const { data: companiesData, error: companiesError, count } = await query
      .order('name', { ascending: true })
      .limit(MAX_COMPANIES);

    if (companiesError) {
      console.error('Error fetching companies:', companiesError);
      return { companies: [], count: 0 };
    }

    if (!companiesData || companiesData.length === 0) {
      return { companies: [], count: count || 0 };
    }

    // Transform and sort the data
    // Handle the nested company_insights structure
    const companiesWithInsights = companiesData.map((company: any) => {
      const insights = Array.isArray(company.company_insights) 
        ? company.company_insights[0] 
        : company.company_insights;
      
      const totalOpenPositions = insights?.total_open_positions ?? 0;
      const lastJobPostedAt = insights?.last_job_posted_at ?? null;
      
      return {
        id: company.id,
        name: company.name,
        slug: company.slug,
        domain: company.domain,
        logo_url: company.logo_url,
        remote_policy: company.remote_policy,
        industry: company.industry,
        team_size: company.team_size,
        open_positions_count: totalOpenPositions,
        // Store raw values for sorting
        _sortKey: {
          hasOpenRoles: totalOpenPositions > 0,
          totalOpenPositions,
          lastJobPostedAt: lastJobPostedAt ? new Date(lastJobPostedAt).getTime() : 0,
        },
      };
    });

    // Sort by:
    // 1. Companies with open roles first (hasOpenRoles DESC)
    // 2. Then by total_open_positions DESC (within open roles group)
    // 3. Then by last_job_posted_at DESC (most recent first) - applies to both groups
    // 4. Then by name ASC (stable fallback)
    companiesWithInsights.sort((a, b) => {
      // Primary: has open roles
      if (a._sortKey.hasOpenRoles !== b._sortKey.hasOpenRoles) {
        return a._sortKey.hasOpenRoles ? -1 : 1;
      }
      
      // Secondary: total open positions (only relevant if both have open roles)
      if (a._sortKey.hasOpenRoles && b._sortKey.hasOpenRoles) {
        if (a._sortKey.totalOpenPositions !== b._sortKey.totalOpenPositions) {
          return b._sortKey.totalOpenPositions - a._sortKey.totalOpenPositions;
        }
      }
      
      // Tertiary: last job posted at (applies to both groups)
      if (a._sortKey.lastJobPostedAt !== b._sortKey.lastJobPostedAt) {
        return b._sortKey.lastJobPostedAt - a._sortKey.lastJobPostedAt;
      }
      
      // Quaternary: name ASC (stable fallback)
      return a.name.localeCompare(b.name);
    });

    // Remove the temporary sort key and paginate
    const sortedCompanies = companiesWithInsights.map(({ _sortKey, ...company }) => company);
    const companies: Company[] = sortedCompanies.slice(from, to + 1);
    
    // Use the actual fetched count for pagination (in case we hit MAX_COMPANIES limit)
    const actualCount = sortedCompanies.length;
    const paginationCount = count && count <= MAX_COMPANIES ? count : actualCount;

    return {
      companies,
      count: paginationCount,
    };
  } catch (error) {
    console.error('Error fetching companies:', error);
    return { companies: [], count: 0 };
  }
}


export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; q?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || '1', 10));
  const search = params.q;
  
  const { companies, count } = await getCompanies(page, search);
  const totalPages = Math.ceil(count / PAGE_SIZE);
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, count);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <Link
            href="/"
            className="text-xs text-muted-foreground hover:text-foreground inline-block mb-4 transition-colors"
          >
            ← Back to jobs
          </Link>
          <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-2">
            🏢 Explore Remote Companies
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse {count} companies offering remote work opportunities
          </p>
        </div>

        {/* Companies List with Search */}
        <CompaniesList companies={companies} />

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-between pt-4 border-t border-border">
            <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
            
            <div className="flex items-center gap-1 flex-wrap">
              {/* Helper function to build pagination URL */}
              {(() => {
                const buildPaginationUrl = (pageNum: number) => {
                  const params = new URLSearchParams();
                  if (search) params.set("q", search);
                  params.set("page", pageNum.toString());
                  return `/companies?${params.toString()}`;
                };

                const pageItems = buildPagination(page, totalPages);
                
                return (
                  <>
                    {/* Previous Button */}
                    <Link
                      href={buildPaginationUrl(page - 1)}
                      aria-disabled={page === 1}
                      className={`px-3 py-1 rounded-md text-sm border border-border ${
                        page === 1
                          ? "pointer-events-none opacity-40"
                          : "hover:bg-accent cursor-pointer"
                      }`}
                    >
                      Prev
                    </Link>
                    
                    {/* Page Numbers with Ellipsis */}
                    {pageItems.map((item, idx) => {
                      if (item === "ellipsis") {
                        return (
                          <span
                            key={`ellipsis-${idx}`}
                            className="px-2 py-1 text-sm text-muted-foreground"
                          >
                            …
                          </span>
                        );
                      }
                      
                      return (
                        <Link
                          key={item}
                          href={buildPaginationUrl(item)}
                          className={[
                            "px-3 py-1 rounded-md text-sm border border-border",
                            item === page
                              ? "bg-primary text-primary-foreground pointer-events-none"
                              : "hover:bg-accent cursor-pointer",
                          ].join(" ")}
                        >
                          {item}
                        </Link>
                      );
                    })}
                    
                    {/* Next Button */}
                    <Link
                      href={buildPaginationUrl(page + 1)}
                      aria-disabled={page === totalPages}
                      className={`px-3 py-1 rounded-md text-sm border border-border ${
                        page === totalPages
                          ? "pointer-events-none opacity-40"
                          : "hover:bg-accent cursor-pointer"
                      }`}
                    >
                      Next
                    </Link>
                  </>
                );
              })()}
            </div>
          </div>
        )}

        {/* Newsletter Section */}
        <NewsletterSection />
      </div>
    </main>
  );
}
