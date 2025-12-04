import Link from 'next/link';
import { Suspense } from 'react';
import { JobFilters } from '../components/job-filters';
import { JobList } from '../components/job-list';
import { getJobs, PAGE_SIZE } from '@/lib/jobs';
import { buildPagination } from '@/lib/pagination';
import { remoteJobsConfig } from '@/lib/remoteJobsConfig';

type RawSearchParams =
  | Promise<Record<string, string | string[] | undefined>>
  | Record<string, string | string[] | undefined>;

interface JobsPageProps {
  searchParams: RawSearchParams;
}

// Helper function to build pagination URL
function getPageHref(
  pageNum: number,
  searchQuery?: string,
  employmentType?: string,
  atsOnly?: boolean,
  sort?: 'posted' | 'recent'
): string {
  const params = new URLSearchParams();
  if (searchQuery) params.set("q", searchQuery);
  if (employmentType) params.set("employment_type", employmentType);
  if (atsOnly) params.set("atsOnly", "true");
  if (sort && sort !== 'posted') params.set("sort", sort);
  const queryString = params.toString();

  return queryString ? `/jobs?${queryString}&page=${pageNum}` : `/jobs?page=${pageNum}`;
}

export default async function JobsPage({ searchParams }: JobsPageProps) {
  // ✅ Fix Next 15: searchParams could be Promise
  const params =
    typeof (searchParams as any).then === "function"
      ? await (searchParams as Promise<Record<string, string | string[] | undefined>>)
      : (searchParams as Record<string, string | string[] | undefined>);

  const getFirst = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;

  const rawQ = getFirst(params.q);
  const rawSkill = getFirst(params.skill);
  const rawCategory = getFirst(params.category);

  const skill = rawSkill?.trim();
  const category = rawCategory?.trim();
  const q = rawQ?.trim();
  const page = parseInt(getFirst(params.page) || '1', 10);
  const employmentType = getFirst(params.employment_type);
  const atsOnly = getFirst(params.atsOnly) === 'true';
  const sort = (getFirst(params.sort) as 'posted' | 'recent') || 'posted';

  // 🎯 Query Normalization: skill & category → q
  // Priority: q > category > skill
  // This ensures all searches use the same ILIKE search pipeline for relevant results
  let normalizedQuery = q;
  if (!normalizedQuery && category) {
    normalizedQuery = category;
  }
  if (!normalizedQuery && skill) {
    normalizedQuery = skill;
  }

  console.log("[JobsPage] normalizedQuery =", normalizedQuery);

  // Fetch jobs with normalized query
  const { jobs, count } = await getJobs({
    searchQuery: normalizedQuery || undefined,
    page,
    employmentType,
    atsOnly,
    sort,
  });

  const totalPages = Math.ceil(count / PAGE_SIZE);
  const from = (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(page * PAGE_SIZE, count);

  // Determine active filter for display
  let activeFilter = '';
  let activeFilterType = '';

  if (skill) {
    activeFilter = skill;
    activeFilterType = 'skill';
  } else if (category) {
    activeFilter = category;
    activeFilterType = 'category';
  }

  // Get config for display label
  const configItem = remoteJobsConfig.find(
    (item) =>
      (item.type === 'skill' && item.slug === skill) ||
      (item.type === 'category' && item.slug === category)
  );

  const displayLabel = configItem?.label || activeFilter;

  return (
    <div className="min-h-screen">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {/* Page Header */}
        <header className="mb-8">
          <h1 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground">
            Browse Remote Jobs
          </h1>
          {normalizedQuery && (
            <p className="mt-2 text-sm md:text-base text-muted-foreground">
              {activeFilterType === 'skill'
                ? `Showing jobs matching "${displayLabel}"`
                : activeFilterType === 'category'
                ? `Showing jobs matching "${displayLabel}"`
                : `Search results for "${normalizedQuery}"`}
            </p>
          )}
        </header>

        {/* Search Form - Sticky */}
        <div className="sticky top-[72px] z-30 bg-background/80 backdrop-blur-md border-b border-border -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-row items-center gap-3 py-3">
            {/* Search Form */}
            <form className="flex flex-1 items-center gap-2" action="/jobs" method="GET">
              <input
                type="text"
                name="q"
                defaultValue={normalizedQuery}
                placeholder="Search by title, company, or location..."
                className="flex-1 min-w-0 rounded-lg bg-muted border border-border px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              {employmentType && <input type="hidden" name="employment_type" value={employmentType} />}
              {atsOnly && <input type="hidden" name="atsOnly" value="true" />}
              {sort && sort !== 'posted' && <input type="hidden" name="sort" value={sort} />}
              <button
                type="submit"
                className="px-4 md:px-5 py-2 rounded-lg bg-emerald-500 text-sm font-medium text-black hover:bg-emerald-400 transition-colors whitespace-nowrap"
              >
                Search
              </button>
            </form>

            {/* Filter Pills */}
            <div className="hidden md:block">
              <Suspense fallback={<div className="h-8 w-32 bg-muted animate-pulse rounded-full" />}>
                <JobFilters />
              </Suspense>
            </div>
          </div>
        </div>

        {/* Active Filters Display */}
        {(skill || category) && (
          <div className="mt-4 mb-4 flex items-center gap-2 text-sm">
            <span className="rounded-full bg-emerald-200 text-emerald-900 border border-emerald-300 px-3 py-1 text-xs font-medium dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700">
              {activeFilterType === 'skill' ? 'Skill' : 'Category'}: <span className="font-semibold">{displayLabel}</span>
            </span>
            <Link
              href="/jobs"
              className="text-xs font-medium text-muted-foreground underline underline-offset-4 hover:text-foreground"
            >
              Clear filter
            </Link>
          </div>
        )}

        {/* Jobs List */}
        {jobs.length === 0 ? (
          <div className="mt-8 rounded-lg border border-border bg-muted/60 p-12 text-center">
            <p className="text-lg text-muted-foreground">
              {normalizedQuery
                ? `No jobs found for "${normalizedQuery}". Try a different keyword.`
                : "No jobs found."}
            </p>
            <Link
              href="/jobs"
              className="mt-4 inline-block text-sm font-medium text-emerald-600 hover:text-emerald-500 underline underline-offset-4"
            >
              View all jobs
            </Link>
          </div>
        ) : (
          <>
            <div className="mt-4 mb-2 text-sm text-muted-foreground">
              Showing {from} - {to} of {count.toLocaleString()} jobs
            </div>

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
                          href={getPageHref(page - 1, normalizedQuery, employmentType, atsOnly, sort)}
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
                              href={getPageHref(item, normalizedQuery, employmentType, atsOnly, sort)}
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
                          href={getPageHref(page + 1, normalizedQuery, employmentType, atsOnly, sort)}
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
    </div>
  );
}
