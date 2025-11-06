import { createClient } from '@supabase/supabase-js';
import Link from 'next/link';
import { CompanyLogo } from '../components/company-logo';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';

interface Company {
  id: string;
  name: string;
  slug: string;
  website_url: string | null;
  linkedin_url: string | null;
  careers_url: string | null;
  logo_url: string | null;
  description: string | null;
  remote_policy: string | null;
  created_at: string;
  open_positions_count: number | null;
  domain: string | null;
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
        website_url,
        linkedin_url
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

function getRemotePolicyVariant(remotePolicy: string | null): "success" | "info" | "warning" {
  if (!remotePolicy) return "info";
  const policy = remotePolicy.toUpperCase();
  if (policy === "FULLY REMOTE") return "success";
  if (policy === "REMOTE-FRIENDLY") return "info";
  if (policy === "HYBRID") return "warning";
  return "info";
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
            Companies
          </h1>
          <p className="text-sm text-muted-foreground">
            Browse {count} companies offering remote work opportunities
          </p>
        </div>

        {/* Companies Grid */}
        {companies.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">No companies found.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {companies.map((company) => {
              const openPositions = company.open_positions_count ?? 0;
              return (
                <Card
                  key={company.id}
                  className="p-6 rounded-2xl shadow-sm hover:shadow-md transition-all hover:scale-[1.02] border-border bg-card/60"
                >
                  <div className="flex flex-col h-full">
                    {/* Logo and Name */}
                    <div className="flex items-start gap-4 mb-4">
                      <Link 
                        href={`/companies/${company.slug}`} 
                        className="shrink-0 cursor-pointer"
                      >
                        <CompanyLogo name={company.name} domain={company.domain} size="small" />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <h2 className="text-lg font-semibold text-foreground mb-1 truncate">
                          {company.name}
                        </h2>
                        {company.domain && (
                          <p className="text-sm text-muted-foreground truncate">
                            {company.domain}
                          </p>
                        )}
                      </div>
                    </div>

                    {/* Remote Policy Badge */}
                    {company.remote_policy && (
                      <div className="mb-3">
                        <Badge variant={getRemotePolicyVariant(company.remote_policy)}>
                          {company.remote_policy}
                        </Badge>
                      </div>
                    )}

                    {/* Open Positions */}
                    <div className="mb-4">
                      <p className="text-sm text-muted-foreground">
                        {openPositions === 0 
                          ? "No open positions" 
                          : `${openPositions} open position${openPositions === 1 ? '' : 's'}`}
                      </p>
                    </div>

                    {/* Links */}
                    <div className="mt-auto space-y-2">
                      {(company.website_url || company.linkedin_url) && (
                        <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                          {company.website_url && (
                            <a
                              href={company.website_url}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:text-foreground transition-colors"
                            >
                              Website
                            </a>
                          )}
                          {company.website_url && company.linkedin_url && (
                            <span>·</span>
                          )}
                          {company.linkedin_url && (
                            <a
                              href={company.linkedin_url}
                              target="_blank"
                              rel="noreferrer"
                              className="hover:text-foreground transition-colors"
                            >
                              LinkedIn
                            </a>
                          )}
                        </div>
                      )}

                      {/* View Roles Button */}
                      {openPositions > 0 && (
                        <Link href={`/companies/${company.slug}`}>
                          <Button
                            variant="outline"
                            className="w-full mt-2 text-xs cursor-pointer"
                          >
                            View roles →
                          </Button>
                        </Link>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {count > 0 && totalPages > 1 && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-border">
            <div className="text-sm text-muted-foreground">
              <span>Page {page} of {totalPages}</span>
              <span className="mx-2">·</span>
              <span>Showing {from}–{to} of {count} companies</span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                href={`/companies?page=${page - 1}`}
                className={`px-4 py-2 text-sm rounded-md border border-border transition-colors ${
                  page === 1
                    ? 'pointer-events-none opacity-40'
                    : 'hover:bg-accent cursor-pointer'
                }`}
              >
                Previous
              </Link>
              <Link
                href={`/companies?page=${page + 1}`}
                className={`px-4 py-2 text-sm rounded-md border border-border transition-colors ${
                  page >= totalPages
                    ? 'pointer-events-none opacity-40'
                    : 'hover:bg-accent cursor-pointer'
                }`}
              >
                Next
              </Link>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
