'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { normalizeEmploymentType, formatJobDate } from '@/lib/formatters';
import { getJobLogoUrl } from '@/lib/logo-utils';
import { CompanyLogo } from './company-logo';
import { getWorkStyleBadges, type WorkStyleBadgeId } from '@/lib/work-style-badges';

interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  logo_url: string | null;
}

interface Job {
  id: string;
  title: string;
  company: string | {
    id: string;
    name: string;
    slug: string;
    domain?: string | null;
    logo_url: string | null;
  } | null;
  company_name?: string | null;
  company_slug?: string | null;
  company_id: string | null;
  company_logo?: string | null;
  location: string;
  remote_type: string | null;
  employment_type: string | null;
  salary: string | null;
  description: string | null;
  job_summary: string | null;
  skills: string[] | null;
  slug: string | null;
  source: string;
  source_url: string;
  apply_url: string;
  posted_at: string;
  created_at: string;
  is_ats: boolean;
  is_duplicate_of_ats: boolean;
  ats_provider: string | null;
  companies: Company | null;
}

interface JobListProps {
  jobs: Job[];
}

function buildJobCardSummary(job: Job): string {
  const raw =
    job.job_summary?.trim() ||
    job.description?.trim() ||
    "";

  if (!raw) {
    return "View details for this remote job.";
  }

  // Remove basic HTML tags if they might be present
  const text = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

  if (text.length <= 220) return text;
  return text.slice(0, 220).trimEnd() + "…";
}

/**
 * Get badge styling classes based on badge type
 */
function getBadgeClasses(badgeId: WorkStyleBadgeId): string {
  const baseClasses = "inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal";

  switch (badgeId) {
    case "remote_first":
      // Cyan/teal for remote-first culture (distinct from green ATS badge)
      return `${baseClasses} bg-cyan-500/10 text-cyan-600 dark:text-cyan-400 border border-cyan-500/20`;
    case "global_hiring":
      // Blue-ish for global hiring
      return `${baseClasses} bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20`;
    case "no_timezone_overlap":
      // Amber for timezone flexibility
      return `${baseClasses} bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20`;
    case "async_friendly":
      // Purple-ish for async work
      return `${baseClasses} bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20`;
    case "salary":
      // Outlined subtle for salary
      return `${baseClasses} bg-muted/40 text-muted-foreground border border-border`;
    default:
      return `${baseClasses} bg-muted/40 text-muted-foreground border border-border`;
  }
}

export function JobList({ jobs }: JobListProps) {
  const filteredJobs = jobs.filter((job) => job.slug);

  return (
    <ul className="mt-6 space-y-4">
      {filteredJobs.map((job, index) => {
        const snippet = buildJobCardSummary(job);

        // Extract company data - support both old format (string) and new format (object)
        const companyData = typeof job.company === 'object' && job.company !== null
          ? job.company
          : job.companies;

        const companyName =
          companyData?.name ??
          job.company_name ??
          (typeof job.company === 'string' ? job.company : null) ??
          "Unknown Company";

        const companySlug =
          companyData?.slug ??
          job.company_slug ??
          null;

        // Use getJobLogoUrl for consistent logo priority: companies.logo_url > sanitized job.company_logo > Google favicon
        const companyLogoUrl = getJobLogoUrl(job, companyData);

        const formattedPostedAt = formatJobDate(job.posted_at);

        return (
          <motion.li
            key={job.id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.15, delay: index * 0.01 }}
            className="rounded-2xl border border-border bg-card p-6 hover:shadow-md hover:scale-[1.01] transition-transform"
          >
            <div className="flex items-start gap-4">
              {/* Company Logo - Always render */}
              {companySlug ? (
                <Link href={`/companies/${companySlug}`} className="shrink-0 cursor-pointer">
                  <CompanyLogo
                    name={companyName}
                    logoUrl={companyLogoUrl}
                    domain={companyData?.domain}
                    size="small"
                  />
                </Link>
              ) : (
                <div className="shrink-0">
                  <CompanyLogo
                    name={companyName}
                    logoUrl={companyLogoUrl}
                    domain={companyData?.domain}
                    size="small"
                  />
                </div>
              )}

              {/* Job Content */}
              <div className="flex-1 min-w-0">
                <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div className="flex-1">
                    <div className="flex items-start gap-2 flex-wrap">
                      {job.slug ? (
                        <h2 className="text-lg font-semibold">
                          <Link href={`/jobs/${job.slug}`} className="hover:underline">
                            {job.title}
                          </Link>
                        </h2>
                      ) : (
                        <h2 className="text-lg font-semibold">
                          {job.title}
                        </h2>
                      )}
                      {job.is_ats && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                          <ShieldCheck className="h-3 w-3" />
                          Verified via ATS
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {companySlug ? (
                        <Link
                          href={`/companies/${companySlug}`}
                          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        >
                          {companyName}
                        </Link>
                      ) : (
                        <span className="text-sm font-medium text-muted-foreground">
                          {companyName}
                        </span>
                      )}
                      {" • "}
                      {job.location || "Anywhere"}
                      {formattedPostedAt && ` • ${formattedPostedAt}`}
                      {(() => {
                        const createdAt = job.created_at ? new Date(job.created_at) : null;
                        const isNew =
                          createdAt !== null &&
                          Date.now() - createdAt.getTime() <= 24 * 60 * 60 * 1000;

                        return isNew ? (
                          <>
                            {' • '}
                            <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                              New
                            </span>
                          </>
                        ) : null;
                      })()}
                    </p>

                    {snippet && (
                      <p className="mt-2 text-sm text-muted-foreground line-clamp-3">
                        {snippet}
                      </p>
                    )}

                    {/* Work-style badges - below description */}
                    {(() => {
                      const workStyleBadges = getWorkStyleBadges({
                        location: job.location,
                        remote_type: job.remote_type,
                        is_ats: job.is_ats,
                        salary: job.salary,
                      });

                      return workStyleBadges.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {workStyleBadges.map((badge) => (
                            <span
                              key={badge.id}
                              className={getBadgeClasses(badge.id)}
                            >
                              {badge.label}
                            </span>
                          ))}
                        </div>
                      ) : null;
                    })()}

                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      {job.remote_type && (
                        <span className="px-2 py-1 rounded-full bg-muted text-foreground uppercase tracking-wide">
                          {job.remote_type}
                        </span>
                      )}
                      {normalizeEmploymentType(job.employment_type) && (
                        <span className="px-2 py-1 rounded-full bg-muted text-foreground">
                          {normalizeEmploymentType(job.employment_type)}
                        </span>
                      )}
                      {job.salary && (
                        <span className="px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-500 dark:text-emerald-400">
                          {job.salary}
                        </span>
                      )}
                    </div>
                  </div>

                  {job.slug && (
                    <Link
                      href={`/jobs/${job.slug}`}
                      className="inline-flex items-center justify-center px-4 py-2 text-sm rounded-lg bg-emerald-500 text-black font-medium hover:bg-emerald-400 whitespace-nowrap"
                    >
                      View job
                    </Link>
                  )}
                </div>
              </div>
            </div>
          </motion.li>
        );
      })}
    </ul>
  );
}

