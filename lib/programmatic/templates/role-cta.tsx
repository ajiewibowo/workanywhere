// lib/programmatic/templates/role-cta.tsx

import Link from "next/link";

type RoleJobsCtaProps = {
  hasJobs: boolean;
  title: string;
  /**
   * Link fallback kalau belum ada curated jobs khusus.
   * Default: /remote-jobs (bisa lo ganti ke /jobs kalau mau nanti).
   */
  fallbackHref?: string;
};

export function RoleJobsCta({
  hasJobs,
  title,
  fallbackHref = "/remote-jobs",
}: RoleJobsCtaProps) {
  // Kalau sudah ada recommended jobs block, CTA fallback nggak perlu muncul.
  if (hasJobs) return null;

  return (
    <section className="mt-8 rounded-xl border border-zinc-200/80 bg-zinc-50/60 p-4 dark:border-zinc-800/80 dark:bg-zinc-900/60">
      <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-600 dark:text-zinc-400 uppercase">
        Explore Remote Jobs
      </h2>
      <p className="mt-2 text-sm text-zinc-700 dark:text-zinc-300">
        We haven&apos;t indexed curated jobs yet for{" "}
        <span className="font-medium">{title}</span>.
        Browse all remote opportunities that still match your skills and
        experience.
      </p>
      <div className="mt-3">
        <Link
          href={fallbackHref}
          className="inline-flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-sm font-medium text-zinc-900 shadow-sm transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:hover:bg-zinc-800"
        >
          Browse remote jobs
        </Link>
      </div>
    </section>
  );
}
