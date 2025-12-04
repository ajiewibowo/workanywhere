// lib/tools/components/RecommendedJobsSection.tsx
import Link from 'next/link';
import type { RecommendedJob } from '@/lib/programmatic/job-recommendations';

interface RecommendedJobsSectionProps {
  jobs: RecommendedJob[];
}

export function RecommendedJobsSection({ jobs }: RecommendedJobsSectionProps) {
  if (!jobs || jobs.length === 0) return null;

  return (
    <section className="mt-8 rounded-xl border border-border/50 bg-muted/40 px-4 py-5 sm:px-6 sm:py-6">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
        Recommended remote roles
      </p>
      <ul className="mt-3 space-y-1.5 text-sm">
        {jobs.map((job) => (
          <li key={job.id} className="flex items-start gap-2">
            <span
              aria-hidden
              className="mt-[6px] inline-block h-1.5 w-1.5 rounded-full bg-primary"
            />
            <Link
              href={job.url}
              className="inline-flex flex-col leading-snug hover:underline"
            >
              <span className="font-medium">{job.title}</span>
              <span className="text-xs text-muted-foreground">
                {job.company}
                {job.location ? ` • ${job.location}` : null}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
