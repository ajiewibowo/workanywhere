import type { Metadata } from "next";
import Link from 'next/link';
import { Suspense } from 'react';
import { JobFilters } from './components/job-filters';
import { JobList } from './components/job-list';
import { getJobs, PAGE_SIZE, type Job } from '@/lib/jobs';
import { buildPagination } from '@/lib/pagination';
import { buildCanonical } from '@/lib/seo';
import { remoteJobsConfig } from '@/lib/remoteJobsConfig';

export const metadata: Metadata = {
  alternates: {
    canonical: buildCanonical("/"),
  },
};


export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; page?: string; employment_type?: string; skill?: string; atsOnly?: string }>;
}) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim();
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const employmentType = sp.employment_type || undefined;
  const skill = typeof sp.skill === "string" ? sp.skill : undefined;
  const atsOnly = sp.atsOnly === 'true';
  const { jobs, count } = await getJobs({
    searchQuery: q || undefined,
    page,
    employmentType,
    skill,
    atsOnly,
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
      if (!config) return null;
      return { slug, ...config };
    })
    .filter((cat): cat is { slug: string; label: string; type: "skill" | "category"; keywords: string[]; description?: string } => cat !== null);

  // Fallback to first 10 if none found
  const categoriesToShow = featuredCategories.length > 0 
    ? featuredCategories 
    : remoteJobsConfig.slice(0, 10);

  return (
    <div className="min-h-screen">
      {/* Main Content */}
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Hero Section - Static */}
        <header className="mb-8 text-center">
          <div className="max-w-2xl mx-auto space-y-3">
            <h1 className="text-2xl md:text-3xl font-semibold">
              🌍 Remote Jobs for Everyone
            </h1>
            <p className="text-sm md:text-base text-muted-foreground">
              Remote jobs from companies around the world, in one place.
            </p>
          </div>
        </header>

        {/* Search Form - Sticky */}
        <div className="sticky top-[72px] z-30 bg-background/80 backdrop-blur-md border-b border-border -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between py-3">
            {/* Left: search input */}
            <form className="flex-1 flex items-center gap-2" action="/" method="GET">
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Search by title, company, or location..."
                className="flex-1 rounded-lg bg-muted border border-border px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {employmentType && <input type="hidden" name="employment_type" value={employmentType} />}
              {skill && <input type="hidden" name="skill" value={skill} />}
              {atsOnly && <input type="hidden" name="atsOnly" value="true" />}
              {page > 1 && <input type="hidden" name="page" value="1" />}
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 text-sm font-medium text-black hover:bg-emerald-400 transition-colors whitespace-nowrap"
              >
                Search
              </button>
            </form>

            {/* Right: filter chips */}
            <Suspense fallback={<div className="h-8 w-32 bg-muted animate-pulse rounded-full" />}>
              <JobFilters />
            </Suspense>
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
                <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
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
                  {/* Helper function to build pagination URL */}
                  {(() => {
                    const buildPaginationUrl = (pageNum: number) => {
                      const params = new URLSearchParams();
                      if (q) params.set("q", q);
                      if (employmentType) params.set("employment_type", employmentType);
                      if (skill) params.set("skill", skill);
                      if (atsOnly) params.set("atsOnly", "true");
                      params.set("page", pageNum.toString());
                      return `/?${params.toString()}`;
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
          </>
        )}
      </div>

      {/* Browse Remote Jobs by Category Section */}
      <section className="mx-auto mt-12 max-w-6xl px-4 md:mt-16">
        <div className="mb-6 flex flex-col gap-2 md:mb-8 md:flex-row md:items-end md:justify-between">
          <div>
            <h2 className="text-xl font-semibold tracking-tight md:text-2xl">
              Browse Remote Jobs by Category
            </h2>
            <p className="text-sm text-muted-foreground md:text-base">
              Quickly jump into curated remote job lists for popular skills, roles, and tools.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          {categoriesToShow.map((cat) => (
            <Link
              key={cat.slug}
              href={`/remote-jobs/${cat.slug}`}
              className="text-sm font-medium underline-offset-4 hover:underline"
            >
              {cat.label ?? cat.slug}
            </Link>
          ))}
        </div>
      </section>
      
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
