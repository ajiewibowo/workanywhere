import Link from "next/link";
import { JobList } from "@/app/components/job-list";
import { humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";
import { createServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site";
import {
  buildPagination,
  DEFAULT_CATEGORY_PAGE_SIZE,
  getRangeForPage,
} from "@/lib/pagination";
import { Card, CardContent } from "@/app/components/ui/card";
import { CompanyLogo } from "@/app/components/company-logo";
import type { Job } from "@/lib/jobs";
import { ExploreMoreCategories } from "./explore-more-categories";

// Top company interface (same as getTopCompaniesForCategory)
interface TopCompany {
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
 * Get top companies for a job category (uses categories array filter)
 * Similar to getTopCompaniesForCategory but for job categories
 */
async function getTopCompaniesForJobCategory(
  categorySlug: string,
  limit: number = 6
): Promise<TopCompany[]> {
  const supabase = createServerClient();

  // Query jobs matching the category
  let jobsQuery = supabase
    .from("jobs")
    .select("id, company_id")
    .not("slug", "is", null)
    .not("company_id", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .contains("categories", [categorySlug]);

  const { data: jobRows, error: jobsError } = await jobsQuery;

  if (jobsError) {
    console.error(
      `[getTopCompaniesForJobCategory] Error fetching jobs for ${categorySlug}:`,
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
    .sort(([, countA], [, countB]) => countB - countA)
    .slice(0, limit)
    .map(([companyId]) => companyId);

  if (topCompanyIds.length === 0) {
    return [];
  }

  // Fetch company details
  const { data: companies, error: companiesError } = await supabase
    .from("companies")
    .select("id, name, slug, logo_url, domain, tagline, description")
    .in("id", topCompanyIds);

  if (companiesError) {
    console.error(
      `[getTopCompaniesForJobCategory] Error fetching companies:`,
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
      if (b.jobsInCategory !== a.jobsInCategory) {
        return b.jobsInCategory - a.jobsInCategory;
      }
      return a.name.localeCompare(b.name);
    });

  return topCompanies;
}

interface CategoryJobsPageViewProps {
  slug: string;
  page: number;
}

// Helper function to build pagination URL for category pages
function getCategoryPageHref(slug: string, pageNum: number): string {
  if (pageNum <= 1) {
    return `/jobs/category/${slug}`;
  }
  return `/jobs/category/${slug}/page/${pageNum}`;
}

export async function CategoryJobsPageView({
  slug,
  page,
}: CategoryJobsPageViewProps) {
  const supabase = createServerClient();

  // Fetch jobs by category with pagination
  const { from, to } = getRangeForPage(page, DEFAULT_CATEGORY_PAGE_SIZE);

  let query = supabase
    .from("jobs")
    .select(
      `id, slug, title, company, company_id, company_logo, location, remote_type, employment_type, salary, description, job_summary, skills, source, source_url, apply_url, posted_at, created_at, is_ats, is_duplicate_of_ats,
      companies (
        id,
        name,
        slug,
        domain,
        logo_url
      )`,
      { count: "exact" }
    )
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .contains("categories", [slug])
    .order("posted_at", { ascending: false, nullsFirst: false })
    .range(from, to);

  const { data: jobRows, error, count } = await query;

  if (error) {
    console.error(`[category] Error fetching jobs for ${slug}:`, error);
    if (process.env.NODE_ENV !== "production") {
      throw error;
    }
  }

  // Extract company from joined data
  const validJobs = (jobRows || [])
    .filter((job: any) => job.slug !== null && job.slug !== undefined)
    .map((job: any) => {
      const company =
        Array.isArray(job.companies) && job.companies.length > 0
          ? job.companies[0]
          : job.companies || null;

      return {
        ...job,
        company: company
          ? {
              id: company.id,
              name: company.name,
              slug: company.slug,
              logo_url: company.logo_url,
            }
          : null,
        companies: company,
        company_name: company?.name ?? job.company_name ?? null,
        company_slug: company?.slug ?? null,
        company_logo: job.company_logo ?? null,
      };
    });

  const totalPages = Math.ceil((count || 0) / DEFAULT_CATEGORY_PAGE_SIZE);

  // Get human-readable category name
  const categoryName = humanizeCategorySlug(slug);

  // Fetch top companies for this category
  // For job categories, we need to query differently since they use the categories array
  const topCompanies = await getTopCompaniesForJobCategory(slug, 6);

  // Build JSON-LD for ItemList
  const baseUrl = getSiteUrl();
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${categoryName} Remote Jobs`,
    description: `Browse curated ${categoryName.toLowerCase()} remote jobs from top global companies. Updated daily with new opportunities.`,
    itemListElement: validJobs.map((job, index) => ({
      "@type": "ListItem",
      position: (page - 1) * DEFAULT_CATEGORY_PAGE_SIZE + index + 1,
      url: `${baseUrl}/jobs/${job.slug}`,
      name: job.title,
    })),
  };

  // Build FAQ JSON-LD (generic for job categories)
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: `What types of remote ${categoryName.toLowerCase()} roles are available?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Remote ${categoryName.toLowerCase()} roles can range from individual contributor positions to senior and lead roles. Depending on your experience, you might find opportunities in implementation, operations, strategy, or management. The listings on this page highlight companies that are actively hiring for remote-friendly ${categoryName.toLowerCase()} positions.`,
        },
      },
      {
        "@type": "Question",
        name: `Are remote ${categoryName.toLowerCase()} jobs in high demand?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Yes. As more companies adopt distributed teams, demand for skilled ${categoryName.toLowerCase()} professionals who can collaborate remotely has grown significantly. Many of the companies featured on WorkAnywhere.pro are remote-first or remote-friendly by design, which opens up more opportunities for candidates outside traditional tech hubs.`,
        },
      },
      {
        "@type": "Question",
        name: `Do I need previous remote experience for a remote ${categoryName.toLowerCase()} job?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Previous remote experience is helpful but not always required. Companies usually care most about your core ${categoryName.toLowerCase()} skills, your ability to communicate clearly, and how well you manage your time. When applying, highlight any experience working with distributed teams, async tools, or cross-time-zone projects.`,
        },
      },
      {
        "@type": "Question",
        name: `What skills are important for remote ${categoryName.toLowerCase()} roles?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `In addition to strong ${categoryName.toLowerCase()} fundamentals, employers look for remote-friendly skills like written communication, ownership, and the ability to work autonomously. Familiarity with common remote tools (Slack, Zoom, async docs, modern project management tools) is also a plus.`,
        },
      },
      {
        "@type": "Question",
        name: `Which time zones do companies hiring for remote ${categoryName.toLowerCase()} roles support?`,
        acceptedAnswer: {
          "@type": "Answer",
          text: `Time zone expectations vary by company. Some are flexible globally, while others prefer overlap with regions like North America or Europe. Each job listing on this page includes location or time zone details, so you can filter opportunities that match your schedule.`,
        },
      },
    ],
  };

  return (
    <>
      {/* Structured Data - ItemList */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(itemListSchema),
        }}
      />
      {/* FAQ JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(faqJsonLd),
        }}
      />

      <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
        <header className="space-y-3 text-center mb-8">
          <h1 className="text-3xl font-bold tracking-tight">
            {categoryName} Remote Jobs
          </h1>
          <p className="text-muted-foreground mt-2">
            Discover curated {categoryName.toLowerCase()} remote jobs from
            vetted global companies. Updated frequently with fresh
            opportunities.
          </p>
          {count && count > 0 && (
            <p className="text-sm text-muted-foreground">
              {count} {count === 1 ? "job" : "jobs"} found
            </p>
          )}
        </header>

        {/* About this category - SEO intro */}
        <section className="mb-8 rounded-lg border border-border bg-muted/30 p-6">
          <h2 className="text-lg font-semibold mb-2">
            About {categoryName} Remote Jobs
          </h2>
          <p className="text-sm text-muted-foreground">
            Remote {categoryName.toLowerCase()} jobs offer the flexibility to
            work from anywhere while building meaningful careers. Whether
            you're experienced or just starting out, these positions provide
            opportunities to grow your skills and work with teams that value
            remote-first culture. Companies worldwide are actively hiring for{" "}
            {categoryName.toLowerCase()} roles, offering competitive
            compensation and innovative work environments.
          </p>
        </section>

        {/* Top companies hiring for this category */}
        {topCompanies.length > 0 && (
          <section aria-labelledby="top-companies-heading" className="mt-8">
            <h2 id="top-companies-heading" className="text-lg font-semibold">
              Top companies hiring for {categoryName}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Companies with the most open roles in {categoryName}.
            </p>

            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {topCompanies.map((company) => {
                return (
                  <Link
                    key={company.id}
                    href={`/companies/${company.slug}`}
                    className="group"
                  >
                    <Card className="h-full min-h-[120px] rounded-xl border-0 bg-muted/40 transition hover:bg-muted/60 hover:shadow-md">
                      <CardContent className="flex h-full items-center gap-3 px-4 py-4">
                        <CompanyLogo
                          name={company.name}
                          logoUrl={company.logo_url}
                          domain={company.domain}
                          size="small"
                        />

                        <div className="flex-1 space-y-1">
                          <h3 className="text-sm font-semibold leading-snug line-clamp-1 group-hover:underline">
                            {company.name}
                          </h3>
                          {company.tagline || company.description ? (
                            <p className="text-[11px] text-muted-foreground line-clamp-2">
                              {company.tagline || company.description}
                            </p>
                          ) : null}
                          <p className="text-[11px] font-medium text-emerald-400">
                            {company.jobsInCategory} open role
                            {company.jobsInCategory > 1 ? "s" : ""} in{" "}
                            {categoryName}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Jobs List */}
        {validJobs.length === 0 ? (
          <div className="mt-8 rounded-lg border border-border bg-muted/60 p-12 text-center">
            <p className="text-lg text-muted-foreground">
              No remote {categoryName.toLowerCase()} jobs found yet. Check back
              soon — the feed updates daily.
            </p>
            <Link
              href="/"
              className="mt-4 inline-block text-sm text-emerald-500 hover:underline"
            >
              Browse all remote jobs
            </Link>
          </div>
        ) : (
          <>
            <section>
              <JobList jobs={validJobs} />
            </section>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-8 flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-border">
                <p className="text-sm text-muted-foreground">
                  Page {page} of {totalPages}
                </p>

                <div className="flex items-center gap-1 flex-wrap">
                  {(() => {
                    const pageItems = buildPagination(page, totalPages);

                    return (
                      <>
                        {/* Previous Button */}
                        <Link
                          href={getCategoryPageHref(slug, page - 1)}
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
                              href={getCategoryPageHref(slug, item)}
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
                          href={getCategoryPageHref(slug, page + 1)}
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

            {/* Explore More Remote Categories - Internal links for SEO */}
            <ExploreMoreCategories
              currentSlug={slug}
              hideEmptyCategories={true}
            />
          </>
        )}

        {/* FAQ Section */}
        <section className="mx-auto mt-12 max-w-5xl px-4 md:mt-16">
          <div className="mb-6 md:mb-8">
            <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
              {categoryName} Remote Jobs – Frequently Asked Questions
            </h2>
            <p className="mt-1 text-sm text-muted-foreground md:text-base">
              Answers to common questions about finding and working in remote{" "}
              {categoryName.toLowerCase()} roles.
            </p>
          </div>

          <div className="space-y-4">
            {/* Q1 */}
            <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                What types of remote {categoryName.toLowerCase()} roles are
                available?
              </summary>
              <div className="mt-2 text-sm text-muted-foreground">
                Remote {categoryName.toLowerCase()} roles can range from
                individual contributor positions to senior and lead roles.
                Depending on your experience, you might find opportunities in
                implementation, operations, strategy, or management. The
                listings on this page highlight companies that are actively
                hiring for remote-friendly {categoryName.toLowerCase()}{" "}
                positions.
              </div>
            </details>

            {/* Q2 */}
            <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                Are remote {categoryName.toLowerCase()} jobs in high demand?
              </summary>
              <div className="mt-2 text-sm text-muted-foreground">
                Yes. As more companies adopt distributed teams, demand for
                skilled {categoryName.toLowerCase()} professionals who can
                collaborate remotely has grown significantly. Many of the
                companies featured on WorkAnywhere.pro are remote-first or
                remote-friendly by design, which opens up more opportunities for
                candidates outside traditional tech hubs.
              </div>
            </details>

            {/* Q3 */}
            <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                Do I need previous remote experience for a remote{" "}
                {categoryName.toLowerCase()} job?
              </summary>
              <div className="mt-2 text-sm text-muted-foreground">
                Previous remote experience is helpful but not always required.
                Companies usually care most about your core{" "}
                {categoryName.toLowerCase()} skills, your ability to communicate
                clearly, and how well you manage your time. When applying,
                highlight any experience working with distributed teams, async
                tools, or cross-time-zone projects.
              </div>
            </details>

            {/* Q4 */}
            <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                What skills are important for remote{" "}
                {categoryName.toLowerCase()} roles?
              </summary>
              <div className="mt-2 text-sm text-muted-foreground">
                In addition to strong {categoryName.toLowerCase()}{" "}
                fundamentals, employers look for remote-friendly skills like
                written communication, ownership, and the ability to work
                autonomously. Familiarity with common remote tools (Slack, Zoom,
                async docs, modern project management tools) is also a plus.
              </div>
            </details>

            {/* Q5 */}
            <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                Which time zones do companies hiring for remote{" "}
                {categoryName.toLowerCase()} roles support?
              </summary>
              <div className="mt-2 text-sm text-muted-foreground">
                Time zone expectations vary by company. Some are flexible
                globally, while others prefer overlap with regions like North
                America or Europe. Each job listing on this page includes
                location or time zone details, so you can filter opportunities
                that match your schedule.
              </div>
            </details>
          </div>
        </section>
      </main>
    </>
  );
}
