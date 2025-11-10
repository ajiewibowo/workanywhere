import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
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

  return {
    title,
    description,
    alternates: {
      canonical: buildCanonical(`/remote-jobs/${slug}`),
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
    .select("id, name, slug, domain");

  // Define company type explicitly
  type Company = {
    id: string;
    name: string;
    slug: string;
    domain: string | null;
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

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">
          {config.label} Remote Jobs
        </h1>
        <p className="text-sm text-muted-foreground">
          {config.description ||
            `Find curated remote ${config.label.toLowerCase()} jobs from verified companies worldwide. Updated daily.`}
        </p>
      </header>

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

          {/* Internal links for SEO */}
          {(() => {
            const relatedSlugs = getRelatedSlugs(slug);
            const relatedConfigs = relatedSlugs
              .map((rSlug) => getRemoteJobsConfigBySlug(rSlug))
              .filter((c): c is NonNullable<typeof c> => c !== null);

            if (relatedConfigs.length === 0) return null;

            return (
              <p className="mt-6 text-xs text-muted-foreground">
                Looking for something else? Try{" "}
                {relatedConfigs.map((rConfig, index) => (
                  <Fragment key={rConfig.slug}>
                    {index > 0 &&
                      (index === relatedConfigs.length - 1 ? " or " : ", ")}
                    <Link
                      href={`/remote-jobs/${rConfig.slug}`}
                      className="hover:underline"
                    >
                      {rConfig.label}
                    </Link>
                  </Fragment>
                ))}{" "}
                remote jobs.
              </p>
            );
          })()}

          {/* SEO-friendly content */}
          <div className="pt-8 border-t border-border">
            <div className="prose prose-sm max-w-none text-muted-foreground">
              <p className="text-sm">
                These remote {config.label.toLowerCase()} jobs are updated daily
                from verified companies worldwide. Work from anywhere, on your
                own schedule, with teams that value remote-first culture and
                global collaboration.
              </p>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

