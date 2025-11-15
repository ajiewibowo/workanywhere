'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { normalizeEmploymentType, formatJobDate } from '@/lib/formatters';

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
  company: string;
  company_id: string | null;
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

export function JobList({ jobs }: JobListProps) {
  const filteredJobs = jobs.filter((job) => job.slug);

  return (
    <ul className="mt-6 space-y-4">
      {filteredJobs.map((job, index) => {
        const snippet = buildJobCardSummary(job);

        const company = job.companies;
        const companyName = company?.name ?? job.company ?? "Unknown company";
        const domain = company?.domain ?? null;
        const logoUrl = company?.logo_url ?? null;

        const formattedPostedAt = formatJobDate(job.posted_at);

        // Determine the logo source with proper priority:
        // 1. company.logo_url (from DB - can be data:image SVG or external URL)
        // 2. logo.dev via domain
        // 3. single letter fallback
        const renderLogo = () => {
          if (logoUrl) {
            return (
              <div className="h-10 w-10 rounded-xl overflow-hidden shrink-0">
                <img
                  src={logoUrl}
                  alt={companyName}
                  className="h-full w-full object-cover block"
                />
              </div>
            );
          }
          if (domain && process.env.NEXT_PUBLIC_LOGODEV_TOKEN) {
            return (
              <div className="h-10 w-10 rounded-xl overflow-hidden shrink-0">
                <img
                  src={`https://img.logo.dev/${domain}?token=${process.env.NEXT_PUBLIC_LOGODEV_TOKEN}`}
                  alt={companyName}
                  className="h-full w-full object-cover block"
                />
              </div>
            );
          }
          return (
            <div className="h-10 w-10 flex items-center justify-center bg-muted text-foreground font-semibold rounded-xl shrink-0">
              {companyName.charAt(0).toUpperCase()}
            </div>
          );
        };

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
              {/* Company Logo */}
              {company?.slug ? (
                <Link href={`/companies/${company.slug}`} className="shrink-0 cursor-pointer">
                  {renderLogo()}
                </Link>
              ) : company ? (
                <div className="shrink-0">
                  {renderLogo()}
                </div>
              ) : null}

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
                      {company ? (
                        <>
                          {company.slug ? (
                            <Link 
                              href={`/companies/${company.slug}`} 
                              className="hover:underline font-medium"
                            >
                              {companyName}
                            </Link>
                          ) : (
                            <span>{companyName}</span>
                          )}
                          {" • "}
                        </>
                      ) : (
                        <>{companyName} • </>
                      )}
                      {job.location || "Anywhere"}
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

