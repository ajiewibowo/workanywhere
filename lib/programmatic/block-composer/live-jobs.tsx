/**
 * Live Jobs Block
 * 
 * Displays a list of jobs for a role entity.
 * Part of Programmatic Engine v1 - Skeleton implementation.
 */

import Link from "next/link";
import type { RoleEntity } from "../entity-resolver";
import type { ProgrammaticJob } from "../data-loader";

interface LiveJobsBlockProps {
  entity: RoleEntity;
  jobs: ProgrammaticJob[];
}

export function LiveJobsBlock({ entity, jobs }: LiveJobsBlockProps) {
  if (jobs.length === 0) {
    return (
      <section className="mt-8 rounded-lg border border-border bg-muted/60 p-12 text-center">
        <p className="text-lg text-muted-foreground">
          No remote {entity.name.toLowerCase()} jobs found yet. Check back soon — the feed updates daily.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block text-sm text-emerald-500 hover:underline"
        >
          Browse all remote jobs
        </Link>
      </section>
    );
  }

  return (
    <section className="mt-8">
      <h2 className="text-2xl font-semibold tracking-tight text-foreground mb-6">
        Latest {entity.name} Jobs
      </h2>
      <ul className="space-y-4">
        {jobs.map((job) => (
          <li
            key={job.id}
            className="rounded-lg border border-border bg-card p-6 hover:border-emerald-500/50 transition-colors"
          >
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-foreground mb-2">
                  <Link
                    href={job.url}
                    className="hover:text-emerald-500 transition-colors"
                  >
                    {job.title}
                  </Link>
                </h3>
                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                  <span className="font-medium">{job.companyName}</span>
                  {job.locationText && (
                    <span className="flex items-center gap-1">
                      📍 {job.locationText}
                    </span>
                  )}
                </div>
              </div>
              <Link
                href={job.url}
                className="inline-flex items-center justify-center px-4 py-2 text-sm rounded-lg bg-emerald-500 text-black font-medium hover:bg-emerald-400 whitespace-nowrap"
              >
                View job
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

