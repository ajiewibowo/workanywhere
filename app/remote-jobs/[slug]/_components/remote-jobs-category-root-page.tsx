import Link from "next/link";
import { JobList } from "@/app/components/job-list";
import {
  getRemoteJobsConfigOrFallback,
  remoteJobsConfig,
} from "@/lib/remoteJobsConfig";
import { getTierSCategoryConfig } from "@/lib/categories/tierSCategoryMap";
import { createServerClient } from "@/lib/supabase/server";
import {
  getRelatedSlugs,
  getRemoteJobsConfigBySlug,
} from "@/lib/remoteJobsInternalLinks";
import { getSiteUrl } from "@/lib/site";
import {
  remoteJobsFaqConfig,
  type RemoteJobsFaqCategoryConfig,
} from "@/lib/remoteJobsFaqConfig";
import { getTopCompaniesForCategory } from "@/lib/getTopCompaniesForCategory";
import { Card, CardContent } from "@/app/components/ui/card";
import { CompanyLogo } from "@/app/components/company-logo";
import { buildPagination, DEFAULT_CATEGORY_PAGE_SIZE, getRangeForPage } from "@/lib/pagination";

// Use shared page size constant
export const CATEGORY_PAGE_SIZE = DEFAULT_CATEGORY_PAGE_SIZE;

interface RemoteJobsCategoryRootPageProps {
  slug: string;
  page: number;
}

// Helper function to build pagination URL
function getCategoryPageHref(slug: string, pageNum: number): string {
  if (pageNum <= 1) {
    return `/remote-jobs/${slug}`;
  }
  return `/remote-jobs/${slug}/page/${pageNum}`;
}

export async function RemoteJobsCategoryRootPage({
  slug,
  page,
}: RemoteJobsCategoryRootPageProps) {
  const config = getRemoteJobsConfigOrFallback(slug);
  const tierSConfig = getTierSCategoryConfig(slug);

  const supabase = createServerClient();

  // Fetch top companies for this category
  const topCompanies = await getTopCompaniesForCategory(config, 6);

  // Build filters based on config keywords
  // For skills: primarily filter by skills array
  // For categories: combine title patterns and skills array
  const titleFilters = config.keywords.map(
    (keyword) => `title.ilike.%${keyword}%`
  );
  const skillsFilters = config.keywords.map(
    (keyword) => `skills.cs.{${keyword}}`
  );

  // Combine all filters
  const allFilters = [...titleFilters, ...skillsFilters];

  // Build base query - select all fields needed for JobList with company join
  let query = supabase
    .from("jobs")
    .select(
      `id, slug, title, company, company_id, company_logo, location, remote_type, employment_type, salary, description, job_summary, skills, source, source_url, apply_url, posted_at, created_at, is_ats, is_duplicate_of_ats,
      companies (
        id,
        name,
        slug,
        domain,
        logo_url,
        open_positions_count
      )`,
      { count: "exact" }
    )
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

  // Apply keyword filters
  if (allFilters.length > 0) {
    query = query.or(allFilters.join(","));
  }

  // Calculate pagination using shared helper
  const { from, to } = getRangeForPage(page, CATEGORY_PAGE_SIZE);

  // Order and paginate
  query = query
    .order("posted_at", { ascending: false, nullsFirst: false })
    .range(from, to);

  const { data: jobRows, error, count } = await query;

  if (error) {
    console.error(`[remote-jobs] Error fetching jobs for ${slug}:`, error);
    if (process.env.NODE_ENV !== "production") {
      throw error;
    }
  }

  // Extract company from joined data (companies is an array from Supabase join)
  const validJobs = (jobRows || [])
    .filter((job: any) => job.slug !== null && job.slug !== undefined)
    .map((job: any) => {
      const company = Array.isArray(job.companies) && job.companies.length > 0
        ? job.companies[0]
        : (job.companies || null);

      return {
        ...job,
        company: company ? {
          id: company.id,
          name: company.name,
          slug: company.slug,
          logo_url: company.logo_url,
          open_positions_count: company.open_positions_count,
        } : null,
        companies: company,
        // Populate derived fields from companies relation
        company_name: company?.name ?? job.company_name ?? null,
        company_slug: company?.slug ?? null,
        company_logo: job.company_logo ?? null,
      };
    });

  const totalPages = Math.ceil((count || 0) / CATEGORY_PAGE_SIZE);

  const baseUrl = getSiteUrl();
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: tierSConfig ? tierSConfig.title : `${config.label} Remote Jobs`,
    description: tierSConfig
      ? tierSConfig.intent
      : config.description || `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide.`,
    itemListElement: validJobs.map((job, index) => ({
      "@type": "ListItem",
      position: (page - 1) * CATEGORY_PAGE_SIZE + index + 1,
      url: `${baseUrl}/jobs/${job.slug}`,
      name: job.title,
    })),
  };

  // Derive category name for FAQ and display
  const rawLabel = config.label || slug;
  const categoryName = rawLabel.replace(/ Remote Jobs$/i, "");

  // Fetch FAQ config for this category
  const faqConfig: RemoteJobsFaqCategoryConfig | undefined =
    remoteJobsFaqConfig[slug as keyof typeof remoteJobsFaqConfig];

  // Build FAQ JSON-LD
  const faqJsonLd = faqConfig
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: faqConfig.items.map((item) => ({
          "@type": "Question",
          name: item.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: item.answer,
          },
        })),
      }
    : {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        mainEntity: [
          {
            "@type": "Question",
            name: `What types of remote ${categoryName} roles are available?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `Remote ${categoryName} roles can range from individual contributor positions to senior and lead roles. Depending on your experience, you might find opportunities in implementation, operations, strategy, or management. The listings on this page highlight companies that are actively hiring for remote-friendly ${categoryName} positions.`,
            },
          },
          {
            "@type": "Question",
            name: `Are remote ${categoryName} jobs in high demand?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `Yes. As more companies adopt distributed teams, demand for skilled ${categoryName} professionals who can collaborate remotely has grown significantly. Many of the companies featured on WorkAnywhere.pro are remote-first or remote-friendly by design, which opens up more opportunities for candidates outside traditional tech hubs.`,
            },
          },
          {
            "@type": "Question",
            name: `Do I need previous remote experience for a remote ${categoryName} job?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `Previous remote experience is helpful but not always required. Companies usually care most about your core ${categoryName} skills, your ability to communicate clearly, and how well you manage your time. When applying, highlight any experience working with distributed teams, async tools, or cross-time-zone projects.`,
            },
          },
          {
            "@type": "Question",
            name: `What skills are important for remote ${categoryName} roles?`,
            acceptedAnswer: {
              "@type": "Answer",
              text: `In addition to strong ${categoryName} fundamentals, employers look for remote-friendly skills like written communication, ownership, and the ability to work autonomously. Familiarity with common remote tools (Slack, Zoom, async docs, modern project management tools) is also a plus.`,
            },
          },
          {
            "@type": "Question",
            name: `Which time zones do companies hiring for remote ${categoryName} roles support?`,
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
            {tierSConfig ? tierSConfig.title : `${config.label} Remote Jobs`}
          </h1>
          {tierSConfig && tierSConfig.shortIntro && (
            <p className="text-muted-foreground mt-2">
              {tierSConfig.shortIntro}
            </p>
          )}
          {!tierSConfig && (
            <p className="text-muted-foreground mt-2">
              {config.description ||
                `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide. Updated daily.`}
            </p>
          )}
        </header>

        {/* About this category - SEO intro */}
        <section className="mb-8 rounded-lg border border-border bg-muted/30 p-6">
          <h2 className="text-lg font-semibold mb-2">About {config.label} Remote Jobs</h2>
          {tierSConfig?.longIntro && tierSConfig.longIntro.length > 0 ? (
            <div className="space-y-3">
              {tierSConfig.longIntro.map((paragraph, index) => (
                <p key={index} className="text-sm text-muted-foreground">
                  {paragraph}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {config.type === "skill"
                ? `Remote ${config.label} jobs are in high demand as companies worldwide embrace distributed teams. Whether you're a ${config.label.toLowerCase()} specialist or looking to break into the field, these remote positions offer flexibility, competitive compensation, and opportunities to work with innovative companies from anywhere.`
                : `Remote ${config.label.toLowerCase()} roles span various industries and company sizes. These positions offer the flexibility to work from anywhere while building meaningful careers. Whether you're experienced or just starting out, remote ${config.label.toLowerCase()} jobs provide opportunities to grow your skills and work with teams that value remote-first culture.`}
            </p>
          )}
        </section>

        {/* Top companies hiring for this category */}
        {topCompanies.length > 0 && (
          <section
            aria-labelledby="top-companies-heading"
            className="mt-8"
          >
            <h2
              id="top-companies-heading"
              className="text-lg font-semibold"
            >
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
            No remote {config.label.toLowerCase()} jobs found yet. Check back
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
              <p className="text-sm text-muted-foreground">Page {page} of {totalPages}</p>
              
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

          {/* Related categories - Internal links for SEO */}
          {(() => {
            const relatedSlugs = getRelatedSlugs(slug);
            const relatedConfigs = relatedSlugs
              .map((rSlug) => getRemoteJobsConfigBySlug(rSlug))
              .filter((c): c is NonNullable<typeof c> => c !== null)
              .slice(0, 6);

            // Also get some random categories if we don't have enough related ones
            const allOtherConfigs = remoteJobsConfig
              .filter((item) => item.slug !== slug)
              .filter((item) => !relatedSlugs.includes(item.slug))
              .slice(0, Math.max(0, 6 - relatedConfigs.length));

            const displayConfigs = [...relatedConfigs, ...allOtherConfigs].slice(0, 6);

            if (displayConfigs.length === 0) return null;

            return (
              <aside className="mt-10 border-t pt-6">
                <h2 className="font-semibold mb-3 text-lg">Explore More Remote Categories</h2>
                <ul className="flex flex-wrap gap-3">
                  {displayConfigs.map((rConfig) => (
                    <li key={rConfig.slug}>
                      <Link
                        href={`/remote-jobs/${rConfig.slug}`}
                        className="text-blue-600 hover:underline dark:text-blue-400"
                      >
                        {rConfig.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </aside>
            );
          })()}

        </>
      )}

      {/* FAQ Section */}
      <section className="mx-auto mt-12 max-w-5xl px-4 md:mt-16">
        <div className="mb-6 md:mb-8">
          <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
            {faqConfig?.heading ??
              `${categoryName} Remote Jobs – Frequently Asked Questions`}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground md:text-base">
            {faqConfig?.intro ??
              `Answers to common questions about finding and working in remote ${categoryName.toLowerCase()} roles.`}
          </p>
        </div>

        <div className="space-y-4">
          {faqConfig ? (
            // Category-specific FAQ items
            faqConfig.items.map((item) => (
              <details
                key={item.question}
                className="group rounded-lg border border-border bg-card/40 px-4 py-3"
              >
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  {item.question}
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  {item.answer}
                </div>
              </details>
            ))
          ) : (
            // Generic FAQ fallback
            <>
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
                  remote-friendly by design, which opens up more opportunities
                  for candidates outside traditional tech hubs.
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
                  {categoryName.toLowerCase()} skills, your ability to
                  communicate clearly, and how well you manage your time. When
                  applying, highlight any experience working with distributed
                  teams, async tools, or cross-time-zone projects.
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
                  autonomously. Familiarity with common remote tools (Slack,
                  Zoom, async docs, modern project management tools) is also a
                  plus.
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
            </>
          )}
        </div>
      </section>
      </main>
    </>
  );
}

