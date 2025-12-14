import Link from 'next/link';
import { ShieldCheck } from 'lucide-react';
import { normalizeEmploymentType, formatJobDate } from '@/lib/formatters';
import { getJobLogoUrl } from '@/lib/logo-utils';
import { CompanyLogo } from '@/app/components/company-logo';

// Simple presentational component - no filtering, ranking, or embedding logic
interface JobCardProps {
  job: {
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
    companies?: {
      id: string;
      name: string;
      slug: string;
      domain?: string | null;
      logo_url: string | null;
      open_positions_count?: number | null;
      created_at?: string | null;
    } | null;
    [key: string]: any;
  };
}

function normalizeLocationLabel(raw: string | null | undefined): string {
  if (!raw) return "Anywhere";
  const s = raw.replace(/\s+/g, " ").trim();
  if (!s) return "Anywhere";
  return s;
}

function buildJobCardSummary(job: JobCardProps['job']): string {
  const raw =
    job.job_summary?.trim() ||
    job.description?.trim() ||
    "";

  if (!raw) {
    return "View details for this remote job.";
  }

  const text = raw.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  if (text.length <= 220) return text;
  return text.slice(0, 220).trimEnd() + "…";
}

export function JobCard({ job }: JobCardProps) {
  const snippet = buildJobCardSummary(job);
  const displayLocation = normalizeLocationLabel(job.location);

  // Extract company data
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

  const companyLogoUrl = getJobLogoUrl(job, companyData);
  const formattedPostedAt = formatJobDate(job.posted_at);

  return (
    <li className="rounded-2xl border border-border bg-card p-6 hover:shadow-md hover:scale-[1.01] transition-transform">
      <div className="flex items-start gap-4">
        {/* Company Logo */}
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
              </p>

              {snippet && (
                <p className="mt-2 text-sm text-muted-foreground line-clamp-3">
                  {snippet}
                </p>
              )}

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
    </li>
  );
}

