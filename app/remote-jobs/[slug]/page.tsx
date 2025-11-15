import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { JobList } from "@/app/components/job-list";
import {
  getRemoteJobsConfigOrFallback,
  remoteJobsConfig,
} from "@/lib/remoteJobsConfig";
import { createServerClient } from "@/lib/supabase/server";
import {
  getRelatedSlugs,
  getRemoteJobsConfigBySlug,
} from "@/lib/remoteJobsInternalLinks";
import { buildCanonical } from "@/lib/seo";
import { getSiteUrl } from "@/lib/site";
import {
  remoteJobsFaqConfig,
  type RemoteJobsFaqCategoryConfig,
} from "@/lib/remoteJobsFaqConfig";
import { getTopCompaniesForCategory } from "@/lib/getTopCompaniesForCategory";
import { getCompanyLogoUrl } from "@/lib/company-utils";
import { Card, CardContent } from "@/app/components/ui/card";

export const revalidate = 3600; // ISR: revalidate every hour

export async function generateStaticParams() {
  // Only prebuild canonical slugs from config
  // Fallback slugs will be generated on-demand via ISR
  return remoteJobsConfig.map((item) => ({ slug: item.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const config = getRemoteJobsConfigOrFallback(slug);

  const title = `${config.label} Remote Jobs | WorkAnywhere.pro`;
  const description =
    config.description ||
    `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide. Updated daily.`;
  const url = buildCanonical(`/remote-jobs/${slug}`);

  return {
    title,
    description,
    alternates: {
      canonical: url,
    },
    openGraph: {
      title,
      description,
      url,
      siteName: "WorkAnywhere.pro",
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
    },
  };
}

export default async function RemoteJobsBySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const config = getRemoteJobsConfigOrFallback(slug);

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

  // Build base query - select all fields needed for JobList
  let query = supabase
    .from("jobs")
    .select(
      "id, slug, title, company, company_id, location, remote_type, employment_type, salary, description, job_summary, skills, source, source_url, apply_url, posted_at, created_at, is_ats, is_duplicate_of_ats"
    )
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

  // Apply keyword filters
  if (allFilters.length > 0) {
    query = query.or(allFilters.join(","));
  }

  // Order and limit
  query = query
    .order("posted_at", { ascending: false, nullsFirst: false })
    .limit(50);

  const { data: jobRows, error } = await query;

  if (error) {
    console.error(`[remote-jobs] Error fetching jobs for ${slug}:`, error);
  }

  // Fetch companies for matching
  const { data: companies } = await supabase
    .from("companies")
    .select("id, name, slug, domain, logo_url");

  // Define company type explicitly
  type Company = {
    id: string;
    name: string;
    slug: string;
    domain: string | null;
    logo_url: string | null;
  };

  // Build company lookup maps
  const companiesById: Record<string, Company> = {};
  const companiesByName: Record<string, Company> = {};
  
  // Helper to normalize company name (remove common suffixes)
  const normalizeCompanyName = (name: string): string => {
    return name
      .toLowerCase()
      .replace(/\s+(inc|llc|ltd|limited|co|corporation|corp)\.?$/gi, "")
      .trim();
  };
  
  if (companies) {
    companies.forEach((company) => {
      if (company.id) {
        companiesById[company.id] = company;
      }
      if (company.name) {
        const normalizedName = normalizeCompanyName(company.name);
        companiesByName[normalizedName] = company;
      }
    });
  }

  // Match jobs with companies
  const validJobs = (jobRows || [])
    .filter((job) => job.slug !== null && job.slug !== undefined)
    .map((job) => {
      let matchedCompany = null;
      
      // Try company_id match first
      if (job.company_id && companiesById[job.company_id]) {
        matchedCompany = companiesById[job.company_id];
      } else if (job.company) {
        // Fallback to name-based matching
        const normalizedJobCompany = normalizeCompanyName(job.company);
        matchedCompany = companiesByName[normalizedJobCompany] ?? null;
      }

      return {
        ...job,
        companies: matchedCompany,
      };
    });

  const baseUrl = getSiteUrl();
  const itemListSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${config.label} Remote Jobs`,
    description: config.description || `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide.`,
    itemListElement: validJobs.map((job, index) => ({
      "@type": "ListItem",
      position: index + 1,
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
            {config.label} Remote Jobs
          </h1>
          <p className="text-muted-foreground mt-2">
            {config.description ||
              `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide. Updated daily.`}
          </p>
        </header>

        {/* About this category - SEO intro */}
        <section className="mb-8 rounded-lg border border-border bg-muted/30 p-6">
          <h2 className="text-lg font-semibold mb-2">About {config.label} Remote Jobs</h2>
          <p className="text-sm text-muted-foreground">
            {config.type === "skill"
              ? `Remote ${config.label} jobs are in high demand as companies worldwide embrace distributed teams. Whether you're a ${config.label.toLowerCase()} specialist or looking to break into the field, these remote positions offer flexibility, competitive compensation, and opportunities to work with innovative companies from anywhere.`
              : `Remote ${config.label.toLowerCase()} roles span various industries and company sizes. These positions offer the flexibility to work from anywhere while building meaningful careers. Whether you're experienced or just starting out, remote ${config.label.toLowerCase()} jobs provide opportunities to grow your skills and work with teams that value remote-first culture.`}
          </p>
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
                const logoUrl = getCompanyLogoUrl({
                  logo_url: company.logo_url,
                  domain: company.domain,
                });

                return (
                  <Link
                    key={company.id}
                    href={`/companies/${company.slug}`}
                    className="group"
                  >
                    <Card className="h-full min-h-[120px] rounded-xl border-0 bg-muted/40 transition hover:bg-muted/60 hover:shadow-md">
                      <CardContent className="flex h-full items-center gap-3 px-4 py-4">
                        {logoUrl ? (
                          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                            <Image
                              src={logoUrl}
                              alt={company.name}
                              width={44}
                              height={44}
                              className="h-11 w-11 object-contain"
                            />
                          </div>
                        ) : (
                          <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted">
                            <span className="text-sm font-semibold text-foreground">
                              {company.name.charAt(0).toUpperCase()}
                            </span>
                          </div>
                        )}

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

