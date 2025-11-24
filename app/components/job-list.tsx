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
  open_positions_count?: number | null;
  created_at?: string | null;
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
    open_positions_count?: number | null;
    created_at?: string | null;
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
 * Parse minimum salary from a free-form salary string
 */
function parseSalaryMin(raw: string | null | undefined): number | null {
  if (!raw) return null;

  // Extract all number-like tokens, e.g.:
  // "$60,000 – $80,000" → ["60,000", "80,000"]
  // "€90k - 120k" → ["90", "120"]
  const matches = raw.match(/[\d,.]+/g);
  if (!matches || matches.length === 0) return null;

  // Take the first number as "minimum"
  const first = matches[0].replace(/,/g, '');
  let value = Number(first);
  if (!Number.isFinite(value) || value <= 0) return null;

  // Handle "k" suffix by checking if original string contains "k" near the number
  // If the number is small (< 1000) and the string contains "k", multiply by 1000
  if (value < 1000 && /\d+k/i.test(raw)) {
    value *= 1000;
  }

  return value;
}

/**
 * Check if a date is within the last N days
 */
function isWithinLastNDays(dateInput: string | Date | null | undefined, days: number): boolean {
  if (!dateInput) return false;

  const date =
    typeof dateInput === 'string'
      ? new Date(dateInput)
      : dateInput;

  if (!(date instanceof Date) || isNaN(date.getTime())) {
    return false;
  }

  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);

  // Hanya hitung jika tanggalnya tidak di masa depan
  if (diffDays < 0) return false;

  return diffDays <= days;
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

// Threshold for "Actively hiring" badge
const ACTIVELY_HIRING_THRESHOLD = 5;

// Threshold for "Popular company" badge
const POPULAR_COMPANY_THRESHOLD = 10;

// Threshold for "High salary" badge (annualized, simple heuristic)
const HIGH_SALARY_THRESHOLD = 80000;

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

        // Check if company is actively hiring (>= 5 open positions)
        const openPositions =
          typeof companyData === 'object' && companyData !== null
            ? companyData.open_positions_count ?? null
            : null;

        const isActivelyHiring =
          typeof openPositions === 'number' &&
          openPositions >= ACTIVELY_HIRING_THRESHOLD;

        // Check if company is popular (>= 10 open positions)
        const isPopularCompany =
          typeof openPositions === 'number' &&
          openPositions >= POPULAR_COMPANY_THRESHOLD;

        // Check if job has high salary
        const minSalary = parseSalaryMin(job.salary);
        const isHighSalary =
          minSalary !== null && minSalary >= HIGH_SALARY_THRESHOLD;

        // Check if job has raw salary data
        const hasRawSalary =
          typeof job.salary === 'string' && job.salary.trim().length > 0;

        // Show "Salary disclosed" badge only if salary exists but is not high salary
        const showsSalaryDisclosedBadge =
          !isHighSalary && hasRawSalary;

        // Check if company is a new employer (created within 7 days, 1-2 jobs)
        const isNewEmployer =
          !!companyData &&
          isWithinLastNDays(companyData.created_at ?? null, 7) &&
          (companyData.open_positions_count ?? 0) > 0 &&
          (companyData.open_positions_count ?? 0) <= 2;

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
                        const ageMs = createdAt ? Date.now() - createdAt.getTime() : null;

                        const isNew =
                          ageMs !== null && ageMs <= 24 * 60 * 60 * 1000; // <= 24h

                        const isTrending =
                          ageMs !== null &&
                          ageMs > 24 * 60 * 60 * 1000 &&
                          ageMs <= 72 * 60 * 60 * 1000; // >24h && <=72h

                        if (isNew) {
                          return (
                            <>
                              {' • '}
                              <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-400">
                                New
                              </span>
                            </>
                          );
                        }

                        if (isTrending) {
                          return (
                            <>
                              {' • '}
                              <span className="inline-flex items-center rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-400">
                                Trending
                              </span>
                            </>
                          );
                        }

                        return null;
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

                      const hasAnyBadge = workStyleBadges.length > 0 || isActivelyHiring || isPopularCompany || isHighSalary || showsSalaryDisclosedBadge || isNewEmployer;

                      return hasAnyBadge ? (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {workStyleBadges.map((badge) => (
                            <span
                              key={badge.id}
                              className={getBadgeClasses(badge.id)}
                            >
                              {badge.label}
                            </span>
                          ))}

                          {isActivelyHiring && (
                            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              Actively hiring
                            </span>
                          )}

                          {isPopularCompany && (
                            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-blue-500/10 text-blue-500 dark:text-blue-400 border border-blue-500/20">
                              Popular company
                            </span>
                          )}

                          {isNewEmployer && (
                            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20">
                              New employer
                            </span>
                          )}

                          {isHighSalary && (
                            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                              High salary
                            </span>
                          )}

                          {showsSalaryDisclosedBadge && (
                            <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
                              Salary disclosed
                            </span>
                          )}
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

