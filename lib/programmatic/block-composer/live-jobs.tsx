import Link from "next/link";
import { ProgrammaticRoleConfig, ProgrammaticJobItem } from "../types";
import { Card, CardContent } from "@/app/components/ui/card";
import { getRelatedRolesForSlug } from "../role-linking/role-linking";
import { SectionHeading } from "../templates/Heading";

interface LiveJobsBlockProps {
  role: ProgrammaticRoleConfig;
  jobs: ProgrammaticJobItem[];
}

type LiveJob = {
  title: string;
  company: string;
  url: string;
  location?: string;
  remote?: boolean;
  companyLogoUrl?: string;
  companyLogo?: string;
  logo?: string;
  // various badge flags:
  isRemoteFirst?: boolean;
  remoteFirstCulture?: boolean;
  isActivelyHiring?: boolean;
  activelyHiring?: boolean;
  isPopularCompany?: boolean;
  popularCompany?: boolean;
  isHiringRapidly?: boolean;
  hiringRapidly?: boolean;
  trustScore?: number;
  trustedEmployerScore?: number;
  // timestamp
  postedAt?: string;
  publishedAt?: string;
  createdAt?: string;
  detectedAt?: string;
  updatedAt?: string;
};

/**
 * LiveJobsBlock component for RoleTemplate
 * Displays job listings or empty state with related roles from Knowledge Graph
 * Part of Phase 4 Experience Layer v1
 * Enhanced with logo, badges, and timestamp display
 */
export async function LiveJobsBlock({ role, jobs }: LiveJobsBlockProps) {
  const hasJobs = jobs.length > 0;

  // Fetch related roles only when there are no jobs (for empty state)
  let relatedRoles: Array<{ slug: string; title: string }> = [];
  if (!hasJobs) {
    try {
      const related = await getRelatedRolesForSlug(role.slug, 5);
      relatedRoles = related.map((r) => ({
        slug: r.slug,
        title: r.title,
      }));
    } catch (error) {
      // Silent fallback: if KG fails, empty state still renders without related roles
      // No need to log or throw - graceful degradation
      relatedRoles = [];
    }
  }

  return (
    <section className="space-y-8 mt-16 mb-8">
      {hasJobs ? (
        <>
          {/* --- HEADER + SUBTITLE --- */}
          <div className="space-y-2">
            <SectionHeading>
              🔥 Remote {role.label} jobs hiring now
            </SectionHeading>
            <p className="text-muted-foreground text-sm md:text-base leading-relaxed">
              Jobs matched based on {role.label} skills, tech stack, and remote-friendly filters.
            </p>
          </div>

          {/* --- JOB GRID --- */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {jobs.map((job, i) => (
              <JobCard key={job.id || i} job={job as unknown as LiveJob} />
            ))}
          </div>

          {/* --- CLOSING LABEL --- */}
          <p className="text-muted-foreground/70 text-sm pt-4">
            Showing remote jobs relevant to <span className="text-foreground font-medium">{role.label}</span>.
          </p>
        </>
      ) : (
        <>
          <div>
            <SectionHeading>Remote {role.label} jobs</SectionHeading>
          </div>
          <Card className="border-dashed">
            <CardContent className="p-8 text-center">
              <h3 className="text-lg font-semibold mb-2 text-muted-foreground">
                No active remote {role.label.toLowerCase()} jobs right now
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                We're constantly updating our job listings. Check back soon for
                new remote {role.label.toLowerCase()} opportunities.
              </p>
              <p className="text-xs text-muted-foreground mb-4">
                Tip: Explore related remote roles to discover similar opportunities.
              </p>

              {relatedRoles.length > 0 && (
                <div className="mt-4 text-left border-t border-gray-200 dark:border-gray-700 pt-4">
                  <p className="text-xs font-medium text-muted-foreground mb-2">
                    Explore related roles:
                  </p>
                  <ul className="space-y-1 text-xs">
                    {relatedRoles.map((related) => (
                      <li key={related.slug}>
                        <Link
                          href={`/remote-jobs/${related.slug}`}
                          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 underline"
                        >
                          Remote {related.title} jobs
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </section>
  );
}

/** Coba ambil logo dari berbagai kemungkinan field */
function getJobLogo(job: any): string | undefined {
  return (
    job.companyLogoUrl ||
    job.company_logo_url ||
    job.company_logo ||
    job.logoUrl ||
    job.logo_url ||
    job.logo ||
    job.company?.logoUrl ||
    job.company?.logo_url ||
    job.company?.logo ||
    undefined
  );
}

/** 1–3 badge ala homepage, fallback heuristik sederhana */
function getJobBadges(job: any): string[] {
  const badges: string[] = [];

  // kalau sudah ada badges array dari backend, pakai langsung
  if (Array.isArray(job.badges) && job.badges.length > 0) {
    return job.badges.slice(0, 3);
  }

  // flag boolean yang mungkin ada
  if (job.isRemoteFirst || job.remoteFirstCulture || job.remote_first) {
    badges.push("Remote-first culture");
  }

  if (job.isActivelyHiring || job.activelyHiring || job.actively_hiring) {
    badges.push("Actively hiring");
  }

  if (job.isPopularCompany || job.popularCompany || job.popular_company) {
    badges.push("Popular company");
  }

  if (job.isHiringRapidly || job.hiringRapidly || job.hiring_rapidly) {
    badges.push("Hiring rapidly");
  }

  const trust =
    job.trustScore ??
    job.trustedEmployerScore ??
    job.trusted_employer_score ??
    job.trust_score;

  if (typeof trust === "number") {
    badges.push(`Trusted employer · ${trust}`);
  }

  // fallback heuristik kalau ga ada flag sama sekali: job baru = actively hiring
  if (badges.length === 0) {
    const ts = getRawTimestamp(job);
    if (ts) {
      const diff = getDiffDays(ts);
      if (diff !== null && diff <= 7) {
        badges.push("Actively hiring");
      }
    }
  }

  return badges.slice(0, 3);
}

/** Ambil timestamp dari berbagai field nama */
function getJobTimestamp(job: any): string | null {
  const ts = getRawTimestamp(job);
  if (!ts) return null;

  const diff = getDiffDays(ts);
  if (diff === null) return null;
  if (diff <= 0) return "today";
  if (diff === 1) return "1 day ago";
  return `${diff} days ago`;
}

function getRawTimestamp(job: any): Date | null {
  const source =
    job.postedAt ||
    job.posted_at ||
    job.publishedAt ||
    job.published_at ||
    job.createdAt ||
    job.created_at ||
    job.detectedAt ||
    job.detected_at ||
    job.updatedAt ||
    job.updated_at;

  if (!source) return null;
  const date = new Date(source);
  if (isNaN(date.getTime())) return null;
  return date;
}

function getDiffDays(date: Date): number | null {
  if (!date) return null;
  const diffMs = Date.now() - date.getTime();
  return Math.floor(diffMs / (1000 * 60 * 60 * 24));
}

function getCompanyInitials(name: string): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

function JobCard({ job }: { job: LiveJob }) {
  const logo = getJobLogo(job);
  const badges = getJobBadges(job);
  const timestamp = getJobTimestamp(job);
  const isRemote = job.remote ?? true; // default: remote kalau ga ada info

  return (
    <a
      href={job.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group block rounded-xl bg-card border border-border p-4 md:p-5 hover:bg-accent/60 transition"
    >
      <div className="flex items-start gap-3">
        {/* LOGO / INITIALS */}
        <div className="flex-shrink-0">
          {logo ? (
            <div className="h-10 w-10 rounded-lg overflow-hidden bg-muted flex items-center justify-center">
              <img
                src={logo}
                alt={job.company}
                className="h-full w-full object-contain"
              />
            </div>
          ) : (
            <div className="h-10 w-10 rounded-lg bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground">
              {getCompanyInitials(job.company)}
            </div>
          )}
        </div>

        {/* TEXT */}
        <div className="flex-1 space-y-1.5">
          <h3 className="font-medium text-foreground text-sm md:text-base leading-snug">
            {job.title}
          </h3>
          {job.company && (
            <p className="text-muted-foreground text-xs md:text-sm">{job.company}</p>
          )}

          {job.location && (
            <p className="text-muted-foreground text-xs">{job.location}</p>
          )}

          {/* REMOTE + BADGES digabung jadi chips */}
          { (isRemote || badges.length > 0) && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {isRemote && (
                <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300">
                  Remote
                </span>
              )}

              {badges.map((badge: string, index: number) => (
                <span
                  key={index}
                  className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium bg-muted text-foreground/80 dark:bg-white/8 dark:text-white/80"
                >
                  {badge}
                </span>
              ))}
            </div>
          )}

          {/* TIMESTAMP */}
          {timestamp && (
            <p className="text-muted-foreground/70 text-[11px] mt-2">Posted {timestamp}</p>
          )}
        </div>
      </div>

      {/* BUTTON */}
      <div className="mt-4">
        <div className="bg-emerald-500 text-center py-2 rounded-lg text-sm font-semibold text-black group-hover:bg-emerald-400 transition">
          View Job
        </div>
      </div>
    </a>
  );
}
