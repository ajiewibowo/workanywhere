import Link from 'next/link';
import { CompaniesList } from '../../components/companies-list';
import { NewsletterSection } from '../../components/newsletter-section';
import { buildPagination } from '@/lib/pagination';
import {
  getRemoteCompanies,
  type RemoteCompany,
  PAGE_SIZE
} from '@/lib/companies/getRemoteCompanies';
import { Breadcrumbs } from '@/lib/seo/breadcrumbs';

/**
 * Company type for UI components
 * Maps RemoteCompany fields to the shape expected by CompaniesList
 */
interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  website_url: string | null;
  logo_url: string | null;
  remote_policy: string | null;
  open_positions_count: number;
  industry: string | null;
  team_size: string | null;
  // Additional fields from view for potential UI enhancements
  remote_level: string | null;
  recent_job_count_7d: number | null;
  recent_job_count_30d: number | null;
  actively_hiring: boolean;
}

/**
 * Transform RemoteCompany to Company for UI compatibility
 */
function transformRemoteCompany(rc: RemoteCompany): Company {
  return {
    id: rc.id,
    name: rc.name,
    slug: rc.slug,
    domain: rc.domain,
    website_url: rc.website_url,
    logo_url: rc.logo_url,
    remote_policy: rc.remote_policy,
    open_positions_count: rc.total_open_positions,
    industry: rc.industry,
    team_size: rc.team_size,
    remote_level: rc.remote_level,
    recent_job_count_7d: rc.recent_job_count_7d,
    recent_job_count_30d: rc.recent_job_count_30d,
    actively_hiring: rc.actively_hiring,
  };
}

export async function getCompanies(page: number = 1, search?: string, activeOnly?: boolean): Promise<{ companies: Company[]; count: number }> {
  try {
    // Fetch from remote_companies_directory view
    // This view now includes ALL remote-friendly companies (SEO mode)
    // The activeOnly parameter filters to only companies with actively_hiring = true
    const result = await getRemoteCompanies({
      page,
      searchQuery: search,
      activeOnly
    });

    // Transform to UI-compatible format
    const companies = result.companies.map(transformRemoteCompany);

    return {
      companies,
      count: result.total,
    };
  } catch (error) {
    console.error('Error fetching companies:', error);
    return { companies: [], count: 0 };
  }
}

interface CompaniesRootPageProps {
  page: number;
  searchQuery?: string;
  activeOnly?: boolean;
}

// Helper function to build pagination URL
function getCompaniesPageHref(pageNum: number, searchQuery?: string, activeOnly?: boolean): string {
  const params = new URLSearchParams();
  if (searchQuery) params.set("q", searchQuery);
  if (activeOnly) params.set("active", "1");
  const queryString = params.toString();

  if (pageNum <= 1) {
    // For page 1, use /companies (no /companies/page/1)
    return queryString ? `/companies?${queryString}` : "/companies";
  }
  // For page > 1, use /companies/page/n format
  return queryString ? `/companies/page/${pageNum}?${queryString}` : `/companies/page/${pageNum}`;
}

export async function CompaniesRootPage({
  page,
  searchQuery,
  activeOnly = false,
}: CompaniesRootPageProps) {
  const search = searchQuery;

  const { companies, count } = await getCompanies(page, search, activeOnly);
  const totalPages = Math.ceil(count / PAGE_SIZE);
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, count);

  return (
    <main className="min-h-screen bg-background text-foreground">
      <div className="max-w-6xl mx-auto px-4 py-10">
        {/* Breadcrumbs */}
        <Breadcrumbs
          segments={[
            { label: "Home", href: "/" },
            { label: "Companies" },
          ]}
        />
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-foreground mb-2">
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
              {(() => {
                const pageItems = buildPagination(page, totalPages);
                
                return (
                  <>
                    {/* Previous Button */}
                    <Link
                      href={getCompaniesPageHref(page - 1, search, activeOnly)}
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
                          href={getCompaniesPageHref(item, search, activeOnly)}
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
                      href={getCompaniesPageHref(page + 1, search, activeOnly)}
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

