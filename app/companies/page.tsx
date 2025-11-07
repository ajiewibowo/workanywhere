import { createClient } from '@supabase/supabase-js';
import type { Metadata } from 'next';
import Link from 'next/link';
import { CompaniesList } from '../components/companies-list';
import { NewsletterSection } from '../components/newsletter-section';

export const metadata: Metadata = {
  title: "WorkAnywhere.pro – Companies That Hire Without Borders",
  description:
    "Discover remote-first companies hiring globally. Explore teams, cultures, and roles from employers who truly work anywhere.",
};

interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  remote_policy: string | null;
  open_positions_count: number | null;
  industry: string | null;
  team_size: string | null;
}

const PAGE_SIZE = 50;

async function getCompanies(page: number = 1): Promise<{ companies: Company[]; count: number }> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not set');
    return { companies: [], count: 0 };
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    
    const from = (page - 1) * PAGE_SIZE;
    const to = from + PAGE_SIZE - 1;
    
    // Fetch companies with pagination
    const { data: companies, error: companiesError, count } = await supabase
      .from('companies')
      .select(`
        id,
        name,
        slug,
        domain,
        remote_policy,
        industry,
        team_size
      `, { count: 'exact' })
      .order('name', { ascending: true })
      .range(from, to);

    if (companiesError) {
      console.error('Error fetching companies:', companiesError);
      return { companies: [], count: 0 };
    }

    if (!companies || companies.length === 0) {
      return { companies: [], count: count || 0 };
    }

    // Fetch all job counts efficiently using a single query
    // Get all company_slug values from jobs (this is much more efficient than multiple queries)
    const { data: jobCounts, error: jobCountsError } = await supabase
      .from('jobs')
      .select('company_slug')
      .not('company_slug', 'is', null)
      .limit(100000); // Limit to prevent fetching too many rows

    if (jobCountsError) {
      console.error('Error fetching job counts:', jobCountsError);
      // Return companies without counts if query fails
      return { 
        companies: companies.map(c => ({ ...c, open_positions_count: null })), 
        count: count || 0 
      };
    }

    // Count jobs per company_slug
    const countsMap = new Map<string, number>();
    if (jobCounts) {
      jobCounts.forEach((job) => {
        if (job.company_slug) {
          countsMap.set(job.company_slug, (countsMap.get(job.company_slug) || 0) + 1);
        }
      });
    }

    // Map companies with their counts
    return {
      companies: companies.map((company) => ({
        ...company,
        open_positions_count: countsMap.get(company.slug) ?? 0,
      })),
      count: count || 0,
    };
  } catch (error) {
    console.error('Error fetching companies:', error);
    return { companies: [], count: 0 };
  }
}


export default async function CompaniesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const params = await searchParams;
  const page = Math.max(1, parseInt(params.page || '1', 10));
  
  const { companies, count } = await getCompanies(page);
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
            
            <div className="flex items-center gap-1">
              {/* Helper function to build pagination URL */}
              {(() => {
                const buildPaginationUrl = (pageNum: number) => {
                  const params = new URLSearchParams();
                  params.set("page", pageNum.toString());
                  return `/companies?${params.toString()}`;
                };

                const pages = Array.from({ length: totalPages }, (_, i) => i + 1);
                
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
                    
                    {/* Page Numbers */}
                    {pages.map((pageNum) => (
                      <Link
                        key={pageNum}
                        href={buildPaginationUrl(pageNum)}
                        className={[
                          "px-3 py-1 rounded-md text-sm border border-border",
                          pageNum === page
                            ? "bg-primary text-primary-foreground pointer-events-none"
                            : "hover:bg-accent cursor-pointer",
                        ].join(" ")}
                      >
                        {pageNum}
                      </Link>
                    ))}
                    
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
