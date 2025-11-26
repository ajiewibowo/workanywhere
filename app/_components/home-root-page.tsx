import Link from 'next/link';
import { Suspense } from 'react';
import { JobFilters } from '../components/job-filters';
import { JobList } from '../components/job-list';
import { getJobs, PAGE_SIZE, type Job } from '@/lib/jobs';
import { buildPagination } from '@/lib/pagination';
import { remoteJobsConfig } from '@/lib/remoteJobsConfig';

interface HomeRootPageProps {
  page: number;
  searchQuery?: string;
  employmentType?: string;
  skill?: string;
  atsOnly?: boolean;
  sort?: 'posted' | 'recent';
}

// Helper function to build pagination URL
function getPageHref(pageNum: number, searchQuery?: string, employmentType?: string, skill?: string, atsOnly?: boolean, sort?: 'posted' | 'recent'): string {
  const params = new URLSearchParams();
  if (searchQuery) params.set("q", searchQuery);
  if (employmentType) params.set("employment_type", employmentType);
  if (skill) params.set("skill", skill);
  if (atsOnly) params.set("atsOnly", "true");
  if (sort && sort !== 'posted') params.set("sort", sort);
  const queryString = params.toString();

  if (pageNum <= 1) {
    // For page 1, use / (no /page/1)
    return queryString ? `/?${queryString}` : "/";
  }
  // For page > 1, use /page/n format
  return queryString ? `/page/${pageNum}?${queryString}` : `/page/${pageNum}`;
}

export async function HomeRootPage({
  page,
  searchQuery,
  employmentType,
  skill,
  atsOnly = false,
  sort = 'posted',
}: HomeRootPageProps) {
  const q = (searchQuery ?? "").trim();
  const currentPage = page;
  const showMarketingSections = currentPage <= 1;

  const { jobs, count } = await getJobs({
    searchQuery: q || undefined,
    page,
    employmentType,
    skill,
    atsOnly,
    sort,
  });
  
  const totalPages = Math.ceil(count / PAGE_SIZE);
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, count);

  // Featured categories for homepage linking
  const featuredCategorySlugs = [
    "salesforce",
    "sales",
    "account-management",
    "customer-relationship-management",
    "javascript",
    "typescript",
    "react",
    "product-manager",
    "customer-support",
    "marketing",
  ];

  const featuredCategories = featuredCategorySlugs
    .map((slug) => {
      const config = remoteJobsConfig.find((item) => item.slug === slug);
      return config || null;
    })
    .filter((cat): cat is { slug: string; label: string; type: "skill" | "category"; keywords: string[]; description?: string } => cat !== null);

  // Fallback to first 10 if none found
  const categoriesToShow = featuredCategories.length > 0 
    ? featuredCategories 
    : remoteJobsConfig.slice(0, 10);

  // Category cards for the homepage section
  const categoryCards = [
    {
      slug: "product-manager",
      label: "Product Manager",
      emoji: "📋",
      description: "Lead remote product teams worldwide.",
    },
    {
      slug: "customer-support",
      label: "Customer Support",
      emoji: "🎧",
      description: "Help customers from anywhere.",
    },
    {
      slug: "marketing",
      label: "Marketing",
      emoji: "🚀",
      description: "Grow brands with remote campaigns.",
    },
    {
      slug: "salesforce",
      label: "Salesforce",
      emoji: "🌀",
      description: "CRM admins & developers.",
    },
    {
      slug: "account-management",
      label: "Account Management",
      emoji: "🤝",
      description: "Own key customer relationships.",
    },
    {
      slug: "customer-relationship-management",
      label: "CRM & Customer Success",
      emoji: "📇",
      description: "Retention, loyalty & success roles.",
    },
    {
      slug: "javascript",
      label: "JavaScript",
      emoji: "🟨",
      description: "Frontend & full-stack dev roles.",
    },
    {
      slug: "react",
      label: "React",
      emoji: "⚛️",
      description: "Remote React engineers.",
    },
  ];

  return (
    <div className="min-h-screen">
      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Section - Static */}
        <header className="mb-8 text-center">
          <div className="max-w-2xl mx-auto space-y-3">
            <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
              👨‍💻 Remote Jobs for Everyone
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Remote jobs from companies around the world, in one place.
            </p>
          </div>
        </header>

        {/* Popular Categories Section */}
        <section className="mt-12 mb-8">
          <h2 className="text-xl font-semibold tracking-tight text-foreground mb-4">🔥 Popular Categories</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
            {[
              { name: "React Jobs", slug: "react" },
              { name: "TypeScript Jobs", slug: "typescript" },
              { name: "Product Manager Jobs", slug: "product-manager" },
              { name: "Marketing Jobs", slug: "marketing" },
              { name: "Customer Support Jobs", slug: "customer-support" },
            ].map((cat) => (
              <Link
                key={cat.slug}
                href={`/remote-jobs/${cat.slug}`}
                className="text-sm font-medium underline-offset-4 hover:underline text-muted-foreground hover:text-foreground transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </section>

        {/* Search Form - Sticky */}
        <div className="sticky top-[72px] z-30 bg-background/80 backdrop-blur-md border-b border-border -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-row items-center gap-3 py-3">
            {/* Search Form - Left Group */}
            <form className="flex flex-1 items-center gap-2" action="/" method="GET">
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Search by title, company, or location..."
                className="flex-1 min-w-0 rounded-lg bg-muted border border-border px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {employmentType && <input type="hidden" name="employment_type" value={employmentType} />}
              {skill && <input type="hidden" name="skill" value={skill} />}
              {atsOnly && <input type="hidden" name="atsOnly" value="true" />}
              {sort && sort !== 'posted' && <input type="hidden" name="sort" value={sort} />}
              <button
                type="submit"
                className="px-4 md:px-5 py-2 rounded-lg bg-emerald-500 text-sm font-medium text-black hover:bg-emerald-400 transition-colors whitespace-nowrap"
              >
                Search
              </button>
            </form>

            {/* Filter Pills - Right Group (Hidden on Mobile) */}
            <div className="hidden md:block">
              <Suspense fallback={<div className="h-8 w-32 bg-muted animate-pulse rounded-full" />}>
                <JobFilters />
              </Suspense>
            </div>
          </div>
        </div>


        {/* Jobs List */}
        {jobs.length === 0 ? (
          <div className="mt-8 rounded-lg border border-border bg-muted/60 p-12 text-center">
            <p className="text-lg text-muted-foreground">
              {q
                ? `No jobs found for "${q}". Try a different keyword.`
                : skill
                ? `No jobs found for skill "${skill}".`
                : "No jobs found."}
            </p>
          </div>
        ) : (
          <>
            {skill && (
              <div className="mt-4 mb-4 flex items-center gap-2 text-sm">
                <span className="rounded-full bg-emerald-200 text-emerald-900 border border-emerald-300 px-3 py-1 text-xs font-medium dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700">
                  Filtering by skill: <span className="font-semibold">{skill}</span>
                </span>
                <Link
                  href="/"
                  className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
                >
                  Clear
                </Link>
              </div>
            )}
            <JobList jobs={jobs} />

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
                          href={getPageHref(page - 1, q, employmentType, skill, atsOnly, sort)}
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
                              href={getPageHref(item, q, employmentType, skill, atsOnly, sort)}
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
                          href={getPageHref(page + 1, q, employmentType, skill, atsOnly, sort)}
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
          </>
        )}
      </div>

      {showMarketingSections && (
        <>
          {/* Browse Remote Jobs by Category Section */}
          <section className="mx-auto mt-12 max-w-6xl px-4 md:mt-16">
            <h2 className="text-2xl font-semibold tracking-tight text-foreground">
              Browse Remote Jobs by Category
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Quickly jump into curated remote job lists for popular skills, roles, and tools.
            </p>

            <div className="mt-6 grid gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
              {categoryCards.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/remote-jobs/${cat.slug}`}
                  className="group flex flex-col rounded-xl border border-border bg-muted/40 p-4 transition hover:-translate-y-0.5 hover:bg-muted"
                >
                  <div className="mb-2 text-2xl">{cat.emoji}</div>
                  <div className="font-medium text-foreground group-hover:text-primary">
                    {cat.label}
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {cat.description}
                  </p>
                </Link>
              ))}
            </div>
          </section>

          {/* FAQ Section */}
          <section className="mx-auto mt-12 max-w-6xl px-4 md:mt-16">
            <div className="mb-6 md:mb-8">
              <h2 className="text-xl font-semibold tracking-tight text-foreground md:text-2xl">
                Frequently Asked Questions
              </h2>
              <p className="mt-1 text-sm text-muted-foreground md:text-base">
                Everything you need to know about work-from-anywhere and remote jobs on WorkAnywhere.pro.
              </p>
            </div>

            <div className="space-y-4">
              {/* Q1 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  What is WorkAnywhere.pro?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  WorkAnywhere.pro is a remote-first job board focused on roles that can be done from anywhere, or from a wide range of locations. We curate opportunities from vetted companies and ATS sources so you can quickly find high-quality remote roles without wading through generic job boards.
                </div>
              </details>

              {/* Q2 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  What does "work from anywhere" really mean?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  "Work from anywhere" typically means you are not tied to a single office location. Depending on the company, you may be able to work from any country, from specific regions such as the US or Europe, or within a set of time zones. Each job listing on WorkAnywhere.pro clearly states the location and time zone expectations.
                </div>
              </details>

              {/* Q3 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  How is "work from anywhere" different from "remote work"?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  Remote work often still has location limits, like "remote in the US only" or "remote within Europe". "Work from anywhere" puts location flexibility at the center—many roles are fully distributed and hire across multiple countries or regions. On WorkAnywhere.pro you will see both fully global and region-specific remote roles, but all of them are designed to be done without commuting to a single office.
                </div>
              </details>

              {/* Q4 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  What kinds of companies post jobs on WorkAnywhere.pro?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  We feature roles from product-led tech companies, SaaS startups, scale-ups, and other remote-friendly organizations. Many of the jobs come directly from ATS providers such as Ashby, Recruitee, and Greenhouse, which lets us surface high-quality openings from well-known companies alongside fast-growing smaller teams.
                </div>
              </details>

              {/* Q5 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  How can I find jobs where I can truly work from anywhere in the world?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  Use the search bar and filters to narrow down roles, then look for jobs that mention "worldwide", "global", or broad regions in the location field. Many postings on WorkAnywhere.pro explicitly say "work from anywhere" or "global remote". You can also browse by category or skill to quickly find remote-friendly roles that match your experience.
                </div>
              </details>

              {/* Q6 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  Do I need to be a digital nomad to apply for these jobs?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  Not at all. Some people travel full-time, others work from home, coworking spaces, or a mix of both. Most companies care far more about your skills, reliability, and communication than whether you travel. As long as you can meet their time zone and legal requirements, you can apply from wherever you're most productive.
                </div>
              </details>

              {/* Q7 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  Can I really work from anywhere, or are there location restrictions?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  Every company has its own policies. Some jobs are truly global, while others hire only within certain countries or regions because of payroll, taxes, or legal reasons. We always display the location or region in each job listing so you can quickly see whether you are eligible before applying.
                </div>
              </details>

              {/* Q8 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  What kind of internet connection do I need for these jobs?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  Most work-from-anywhere roles assume you have a stable broadband connection that can handle video calls, screen sharing, and cloud tools. Some employers will specify minimum upload/download speeds in the job description. If your connection is unreliable, investing in better internet or backup options will make a big difference when working remotely.
                </div>
              </details>

              {/* Q9 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  How do remote companies handle time zones?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  Many remote companies define "core hours" where teammates are expected to overlap for meetings and collaboration. Others are mostly async and rely on written communication. On WorkAnywhere.pro, you'll often see preferred time zones or regions listed so you can choose roles that fit your lifestyle and schedule.
                </div>
              </details>

              {/* Q10 */}
              <details className="group rounded-lg border border-border bg-card/40 px-4 py-3">
                <summary className="cursor-pointer text-sm font-medium text-foreground md:text-base">
                  Do these jobs provide benefits for international workers?
                </summary>
                <div className="mt-2 text-sm text-muted-foreground">
                  Many global companies offer benefits regardless of where you live, but the details vary. Some use Employer of Record (EOR) partners to provide country-specific benefits; others offer global stipends for health, home office setups, or learning. We encourage you to review the benefits section of each job and ask about benefits during the hiring process.
                </div>
              </details>
            </div>
          </section>

          {/* FAQ JSON-LD */}
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "FAQPage",
                mainEntity: [
                  {
                    "@type": "Question",
                    name: "What is WorkAnywhere.pro?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "WorkAnywhere.pro is a remote-first job board focused on roles that can be done from anywhere, or from a wide range of locations. We curate opportunities from vetted companies and ATS sources so you can quickly find high-quality remote roles without wading through generic job boards.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "What does \"work from anywhere\" really mean?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "\"Work from anywhere\" typically means you are not tied to a single office location. Depending on the company, you may be able to work from any country, from specific regions such as the US or Europe, or within a set of time zones. Each job listing on WorkAnywhere.pro clearly states the location and time zone expectations.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "How is \"work from anywhere\" different from \"remote work\"?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Remote work often still has location limits, like \"remote in the US only\" or \"remote within Europe\". \"Work from anywhere\" puts location flexibility at the center—many roles are fully distributed and hire across multiple countries or regions. On WorkAnywhere.pro you will see both fully global and region-specific remote roles, but all of them are designed to be done without commuting to a single office.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "What kinds of companies post jobs on WorkAnywhere.pro?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "We feature roles from product-led tech companies, SaaS startups, scale-ups, and other remote-friendly organizations. Many of the jobs come directly from ATS providers such as Ashby, Recruitee, and Greenhouse, which lets us surface high-quality openings from well-known companies alongside fast-growing smaller teams.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "How can I find jobs where I can truly work from anywhere in the world?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Use the search bar and filters to narrow down roles, then look for jobs that mention \"worldwide\", \"global\", or broad regions in the location field. Many postings on WorkAnywhere.pro explicitly say \"work from anywhere\" or \"global remote\". You can also browse by category or skill to quickly find remote-friendly roles that match your experience.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Do I need to be a digital nomad to apply for these jobs?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Not at all. Some people travel full-time, others work from home, coworking spaces, or a mix of both. Most companies care far more about your skills, reliability, and communication than whether you travel. As long as you can meet their time zone and legal requirements, you can apply from wherever you're most productive.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Can I really work from anywhere, or are there location restrictions?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Every company has its own policies. Some jobs are truly global, while others hire only within certain countries or regions because of payroll, taxes, or legal reasons. We always display the location or region in each job listing so you can quickly see whether you are eligible before applying.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "What kind of internet connection do I need for these jobs?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Most work-from-anywhere roles assume you have a stable broadband connection that can handle video calls, screen sharing, and cloud tools. Some employers will specify minimum upload/download speeds in the job description. If your connection is unreliable, investing in better internet or backup options will make a big difference when working remotely.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "How do remote companies handle time zones?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Many remote companies define \"core hours\" where teammates are expected to overlap for meetings and collaboration. Others are mostly async and rely on written communication. On WorkAnywhere.pro, you'll often see preferred time zones or regions listed so you can choose roles that fit your lifestyle and schedule.",
                    },
                  },
                  {
                    "@type": "Question",
                    name: "Do these jobs provide benefits for international workers?",
                    acceptedAnswer: {
                      "@type": "Answer",
                      text: "Many global companies offer benefits regardless of where you live, but the details vary. Some use Employer of Record (EOR) partners to provide country-specific benefits; others offer global stipends for health, home office setups, or learning. We encourage you to review the benefits section of each job and ask about benefits during the hiring process.",
                    },
                  },
                ],
              }),
            }}
          />
        </>
      )}
      
      {/* JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "WorkAnywhere.pro",
            url: "https://workanywhere.pro",
            potentialAction: {
              "@type": "SearchAction",
              target: "https://workanywhere.pro/?q={search_term_string}",
              "query-input": "required name=search_term_string",
            },
          }),
        }}
      />
    </div>
  );
}

