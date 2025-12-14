'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { normalizeEmploymentType, formatJobDate } from '@/lib/formatters';
import { getJobLogoUrl } from '@/lib/logo-utils';
import { CompanyLogo } from './company-logo';
import { getWorkStyleBadges, type WorkStyleBadgeId } from '@/lib/work-style-badges';
import { calculateTrustScore } from '@/lib/trust-score';

// KISS: normalize location for display (fix ATS "state dump" like Datadog)
function normalizeLocationLabel(raw: string | null | undefined): string {
  if (!raw) return "Anywhere";

  const s = raw.replace(/\s+/g, " ").trim();
  if (!s) return "Anywhere";

  // split common separators used by ATS dumps
  const parts = s
    .split(/;|\||•|\n/)
    .map((x) => x.trim())
    .filter(Boolean);

  if (parts.length === 0) return "Anywhere";

  const lower = parts.join(" | ").toLowerCase();
  const hasRemoteToken =
    lower.includes("remote") || lower.includes("work from home") || lower.includes("anywhere");

  // Detect "many US states" dump → Remote (US)
  const usStateNames = new Set([
    "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia",
    "Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland",
    "Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey",
    "New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina",
    "South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming",
    "District of Columbia"
  ]);

  const isUSStateLine = (p: string) => {
    const first = (p.split(",")[0] || "").trim();
    return usStateNames.has(first);
  };

  const mentionsUSA = (p: string) => {
    const t = p.toLowerCase();
    return t.includes("usa") || t.includes("united states") || t.includes("u.s.");
  };

  const usLikeCount = parts.filter((p) => isUSStateLine(p) || mentionsUSA(p)).length;

  // Heuristic: lots of parts + many US-like entries => treat as Remote (US)
  if (parts.length >= 6 && usLikeCount >= 4) {
    return "Remote (US)";
  }

  // If explicitly remote, still prefer Remote (US) when it looks US-heavy
  if (hasRemoteToken) {
    if (usLikeCount >= 2) return "Remote (US)";
    return "Remote";
  }

  // Normal case: shorten long multi-location strings
  const uniq = Array.from(new Set(parts));
  if (uniq.length <= 2) return uniq.join(" · ");
  return `${uniq.slice(0, 2).join(" · ")} · +${uniq.length - 2}`;
}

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

// Flexible job type that accepts both Job and ProgrammaticJobItem (with enriched fields)
// Note: Enriched ProgrammaticJobItem from loadProgrammaticJobsForRole includes slug and other fields
type JobListItem = Job | (Partial<Job> & {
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
  location: string;
  slug?: string | null; // Optional for ProgrammaticJobItem (but enriched jobs have it)
  posted_at?: string;
  created_at?: string;
  remote_type?: string | null;
  salary?: string | null;
  is_ats?: boolean;
  companies?: Company | null;
  isRemote?: boolean;
  [key: string]: any; // Allow extra fields from enrichment
});

interface JobListProps {
  jobs: JobListItem[];
  disableRemoteFilter?: boolean;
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
      return `${baseClasses} bg-cyan-200 text-cyan-900 border border-cyan-300 dark:bg-cyan-900/40 dark:text-cyan-100 dark:border-cyan-700`;
    case "fully_remote":
      // Bright cyan for fully remote role (more prominent than remote-first)
      return `${baseClasses} bg-cyan-200 text-cyan-900 border border-cyan-300 dark:bg-cyan-900/40 dark:text-cyan-100 dark:border-cyan-700`;
    case "hybrid":
      // Orange/amber for hybrid-friendly
      return `${baseClasses} bg-orange-200 text-orange-900 border border-orange-300 dark:bg-orange-900/40 dark:text-orange-100 dark:border-orange-700`;
    case "global_hiring":
      // Blue-ish for global hiring
      return `${baseClasses} bg-blue-200 text-blue-900 border border-blue-300 dark:bg-blue-900/40 dark:text-blue-100 dark:border-blue-700`;
    case "no_timezone_overlap":
      // Amber for timezone flexibility
      return `${baseClasses} bg-amber-200 text-amber-900 border border-amber-300 dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-700`;
    case "async_friendly":
      // Purple-ish for async work
      return `${baseClasses} bg-purple-200 text-purple-900 border border-purple-300 dark:bg-purple-900/40 dark:text-purple-100 dark:border-purple-700`;
    case "salary":
      // Outlined subtle for salary
      return `${baseClasses} bg-zinc-200 text-zinc-800 border border-zinc-300 dark:bg-muted/40 dark:text-muted-foreground dark:border-border`;
    default:
      return `${baseClasses} bg-zinc-200 text-zinc-800 border border-zinc-300 dark:bg-muted/40 dark:text-muted-foreground dark:border-border`;
  }
}

type TrustScoreLevelType = 'low' | 'medium' | 'high' | 'very_high';

function getTrustScoreConfig(level: TrustScoreLevelType, score: number) {
  // Default (low) – biasanya tidak akan dirender
  let label = `Low trust · ${score}`;
  let className =
    'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal border border-red-300 bg-red-200 text-red-900 dark:border-red-500/20 dark:bg-red-500/10 dark:text-red-400';

  if (level === 'medium') {
    label = `Moderate trust · ${score}`;
    className =
      'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal border border-amber-300 bg-amber-200 text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-300';
  } else if (level === 'high') {
    label = `Trusted employer · ${score}`;
    className =
      'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal border border-emerald-300 bg-emerald-200 text-emerald-900 dark:border-emerald-500/20 dark:bg-emerald-500/10 dark:text-emerald-300';
  } else if (level === 'very_high') {
    label = `Highly trusted · ${score}`;
    className =
      'inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal border border-sky-300 bg-sky-200 text-sky-900 dark:border-sky-500/20 dark:bg-sky-500/10 dark:text-sky-300';
  }

  return { label, className };
}

function getTrustSummaryLabel(level: TrustScoreLevelType, score: number): string {
  if (level === 'very_high') {
    return `Highly trusted · ${score}`;
  }
  if (level === 'high') {
    return `Trusted employer · ${score}`;
  }
  if (level === 'medium') {
    return `Moderate trust · ${score}`;
  }
  return '';
}

// Maximum badges to display per job card before showing "+N more"
const MAX_BADGES_PER_JOB = 5;

// Threshold for "Actively hiring" badge
const ACTIVELY_HIRING_THRESHOLD = 5;

// Threshold for "Popular company" badge
const POPULAR_COMPANY_THRESHOLD = 10;

// Threshold for "High salary" badge (annualized, simple heuristic)
const HIGH_SALARY_THRESHOLD = 80000;

export function JobList({ jobs, disableRemoteFilter = false }: JobListProps) {
  // Filter by slug (always required)
  let filteredJobs = jobs.filter((job) => job.slug);
  
  // Filter by isRemote only if disableRemoteFilter is false
  // Note: This handles cases where jobs have isRemote property (ProgrammaticJobItem)
  if (!disableRemoteFilter) {
    filteredJobs = filteredJobs.filter((job: any) => {
      // If job has isRemote property, filter by it
      if ('isRemote' in job) {
        return job.isRemote === true;
      }
      // Otherwise, include all jobs (for regular Job interface)
      return true;
    });
  }
  
  // Quick validation log (can be removed after testing)
  console.log("[JOBLIST_RENDER_COUNT]", filteredJobs.length, "disableRemoteFilter:", disableRemoteFilter);

  return (
    <ul className="mt-6 space-y-4">
      {filteredJobs.map((job, index) => {
        const snippet = buildJobCardSummary(job as Job);
        const displayLocation = normalizeLocationLabel(job.location);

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

        const companyOpenPositions = companyData?.open_positions_count ?? 0;

        const isActivelyHiring =
          typeof openPositions === 'number' &&
          openPositions >= ACTIVELY_HIRING_THRESHOLD;

        // Check if company is popular (>= 10 open positions)
        const isPopularCompany =
          typeof openPositions === 'number' &&
          openPositions >= POPULAR_COMPANY_THRESHOLD;

        // Check if company is young (created within 90 days)
        const isYoungCompany =
          !!companyData?.created_at &&
          isWithinLastNDays(companyData.created_at ?? null, 90);

        // Check if company is hiring rapidly (>= 5 positions + young company)
        const isFastHiring =
          companyOpenPositions >= 5 && isYoungCompany;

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

        // Check if job is from ATS integration
        const isAtsJob = job.is_ats;

        // Get work style badges for trust score calculation
        const workStyleBadges = getWorkStyleBadges({
          location: job.location,
          remote_type: job.remote_type ?? null,
          is_ats: job.is_ats ?? false,
          salary: job.salary ?? null,
        });

        // -----------------------------
        // Trust Score input preparation
        // -----------------------------
        const isRemoteOrRemoteFirst =
          workStyleBadges.some(
            (b) =>
              b.id === 'remote_first' ||
              b.id === 'fully_remote' ||
              b.id === 'hybrid'
          ) || job.remote_type === 'Remote';

        const trustScoreInput = {
          job: {
            createdAt: job.created_at,
            salaryRaw: job.salary,
            isHighSalary,
            isRemoteOrRemoteFirst,
            description: job.description,
          },
          company: companyData
            ? {
                createdAt: companyData.created_at,
                openPositionsCount: companyData.open_positions_count,
                isVerifiedAts: isAtsJob,
                hasLogo: !!companyData.logo_url,
                hasDomain: !!companyData.domain,
              }
            : undefined,
        };

        const trust = calculateTrustScore(trustScoreInput);

        // Trust score computed values (ready for UI rendering in Step 2)
        const trustScore = trust.score;
        const trustScoreLevel = trust.level;
        const trustScoreReasons = trust.reasons;

        // Trust badge display logic
        const shouldShowTrustBadge =
          trustScoreLevel !== 'low' && trustScore >= 40;

        const trustBadgeConfig = shouldShowTrustBadge
          ? getTrustScoreConfig(trustScoreLevel as TrustScoreLevelType, trustScore)
          : null;

        // -----------------------------
        // Company Insight Strip
        // -----------------------------
        const companySignals: string[] = [];

        // 1) Remote policy signal (ambil dari workStyleBadges id)
        const hasFullyRemote = workStyleBadges.some((b) => b.id === 'fully_remote');
        const hasRemoteFirst = workStyleBadges.some((b) => b.id === 'remote_first');
        const hasHybrid = workStyleBadges.some((b) => b.id === 'hybrid');

        if (hasFullyRemote) {
          companySignals.push('Fully remote role');
        } else if (hasRemoteFirst) {
          companySignals.push('Remote-first culture');
        } else if (hasHybrid) {
          companySignals.push('Hybrid-friendly');
        }

        // 2) Employer hiring signals (prioritas tertinggi dulu)
        if (isFastHiring) {
          companySignals.push('Hiring rapidly');
        } else if (isActivelyHiring) {
          companySignals.push('Actively hiring');
        }

        if (isPopularCompany) {
          companySignals.push('Popular company');
        }

        if (isNewEmployer) {
          companySignals.push('New employer');
        }

        // 3) Trust summary (hanya medium ke atas)
        const trustSummary = getTrustSummaryLabel(trustScoreLevel as TrustScoreLevelType, trustScore);
        if (trustSummary) {
          companySignals.push(trustSummary);
        }

        // Batasi maksimum 3 item supaya tetap rapi
        const companySignalsSummary = companySignals.slice(0, 3);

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
              {/* Don't link to "unknown-company" - it's an internal fallback */}
              {companySlug && companySlug !== 'unknown-company' ? (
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
                        <h2 className="text-lg font-semibold text-foreground">
                          <Link href={`/jobs/${job.slug}`} className="hover:underline">
                            {job.title}
                          </Link>
                        </h2>
                      ) : (
                        <h2 className="text-lg font-semibold text-foreground">
                          {job.title}
                        </h2>
                      )}
                      {job.is_ats && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-200 text-emerald-900 border border-emerald-300 px-2 py-0.5 text-[11px] font-medium dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700">
                          <ShieldCheck className="h-3 w-3" />
                          Verified via ATS
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      {/* Don't link to "unknown-company" - it's an internal fallback */}
                      {companySlug && companySlug !== 'unknown-company' ? (
                        <Link
                          href={`/companies/${companySlug}`}
                          className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                        >
                          {companyName}
                        </Link>
                      ) : (
                        <span className="text-sm font-medium text-muted-foreground">
                          {companyName === 'Unknown Company' ? 'Company not disclosed' : companyName}
                        </span>
                      )}
                      {" • "}
                      {displayLocation}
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
                              <span className="inline-flex items-center rounded-full bg-emerald-200 text-emerald-900 border border-emerald-300 px-2 py-0.5 text-[11px] font-medium dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700">
                                New
                              </span>
                            </>
                          );
                        }

                        if (isTrending) {
                          return (
                            <>
                              {' • '}
                              <span className="inline-flex items-center rounded-full bg-amber-200 text-amber-900 border border-amber-300 px-2 py-0.5 text-[11px] font-medium dark:bg-amber-900/40 dark:text-amber-100 dark:border-amber-700">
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
                      // Build badge nodes array
                      const badgeNodes: React.ReactNode[] = [];

                      // 1) Work-style badges
                      for (const badge of workStyleBadges) {
                        badgeNodes.push(
                          <span
                            key={`workstyle-${badge.id}`}
                            className={getBadgeClasses(badge.id)}
                          >
                            {badge.label}
                          </span>
                        );
                      }

                      // 2) Employer-level badges
                      if (isActivelyHiring) {
                        badgeNodes.push(
                          <span
                            key="employer-actively-hiring"
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-emerald-200 text-emerald-900 border border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700"
                          >
                            Actively hiring
                          </span>
                        );
                      }

                      if (isPopularCompany) {
                        badgeNodes.push(
                          <span
                            key="employer-popular"
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-indigo-200 text-indigo-900 border border-indigo-300 dark:bg-indigo-900/40 dark:text-indigo-100 dark:border-indigo-700"
                          >
                            Popular company
                          </span>
                        );
                      }

                      if (isFastHiring) {
                        badgeNodes.push(
                          <span
                            key="employer-fast-hiring"
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-orange-200 text-orange-900 border border-orange-300 dark:bg-orange-900/40 dark:text-orange-100 dark:border-orange-700"
                            title="This employer is opening many roles in a short period of time."
                          >
                            Hiring rapidly
                          </span>
                        );
                      }

                      if (isNewEmployer) {
                        badgeNodes.push(
                          <span
                            key="employer-new"
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-blue-200 text-blue-900 border border-blue-300 dark:bg-blue-900/40 dark:text-blue-100 dark:border-blue-700"
                          >
                            New employer
                          </span>
                        );
                      }

                      // 3) Salary-level badges
                      if (isHighSalary) {
                        badgeNodes.push(
                          <span
                            key="salary-high"
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-emerald-200 text-emerald-900 border border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700"
                          >
                            High salary
                          </span>
                        );
                      } else if (showsSalaryDisclosedBadge) {
                        badgeNodes.push(
                          <span
                            key="salary-disclosed"
                            className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal bg-sky-200 text-sky-900 border border-sky-300 dark:bg-sky-900/40 dark:text-sky-100 dark:border-sky-700"
                          >
                            Salary disclosed
                          </span>
                        );
                      }

                      // 4) Trust badge
                      if (trustBadgeConfig) {
                        badgeNodes.push(
                          <span
                            key="trust"
                            className={trustBadgeConfig.className}
                            title={trustScoreReasons[0] ?? 'Trust score based on employer and job signals'}
                          >
                            {trustBadgeConfig.label}
                          </span>
                        );
                      }

                      if (badgeNodes.length === 0) {
                        return null;
                      }

                      // Calculate overflow
                      const visibleBadges = badgeNodes.slice(0, MAX_BADGES_PER_JOB);
                      const overflowCount = badgeNodes.length - visibleBadges.length;

                      return (
                        <>
                          {/* Company Insight Strip - only show when badges overflow */}
                          {overflowCount > 0 && companySignalsSummary.length > 0 && (
                            <p className="mt-1 text-[12px] text-slate-400">
                              {companySignalsSummary.join(' · ')}
                            </p>
                          )}

                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {visibleBadges.map((node, index) => (
                              <React.Fragment key={index}>{node}</React.Fragment>
                            ))}

                            {overflowCount > 0 && (
                              <span
                                className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-normal border border-zinc-300 bg-zinc-200 text-zinc-800 dark:border-slate-500/30 dark:bg-slate-500/10 dark:text-slate-300"
                                title={`+${overflowCount} more badges`}
                              >
                                +{overflowCount} more
                              </span>
                            )}
                          </div>
                        </>
                      );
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
                        <span className="px-2 py-1 rounded-full bg-emerald-200 text-emerald-900 border border-emerald-300 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30">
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

