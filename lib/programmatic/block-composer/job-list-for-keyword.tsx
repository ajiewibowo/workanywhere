// lib/programmatic/block-composer/job-list-for-keyword.tsx

import { getPrimaryToken } from "@/lib/programmatic/search/normalizeQuery";

type CanonicalKeyword = {
  slug: string;
  title: string;
  intent?: string;
  description?: string;
};

type JobListForKeywordProps = {
  keyword: CanonicalKeyword;
  limit?: number;
};

/**
 * Query blueprint untuk job matching.
 * Sekarang masih simple (token + intent + slug),
 * nanti bisa ditambah:
 *  - centroid_id
 *  - skill cluster
 *  - seniority level
 */
export function buildKeywordJobQuery(keyword: CanonicalKeyword) {
  const primaryToken = getPrimaryToken(keyword.title);

  return {
    primaryToken,        // misal: "frontend", "python", "marketing"
    intent: keyword.intent ?? null, // misal: "software-dev", "marketing"
    slug: keyword.slug,  // untuk logging / analytics / debug
  };
}

/**
 * JobListForKeywordBlock (Skeleton)
 * ----------------------------------------
 * Phase ini:
 *  - Belum ada real job fetch
 *  - Hanya placeholder + struktur list
 *  - CTA aman: selalu ada jalan ke /jobs
 *
 * Nanti di Phase 10:
 *  - Integrasi ke job search engine / centroid matcher
 *  - jobs[] diisi dari lib/jobs atau service matching
 */
export async function JobListForKeywordBlock({
  keyword,
  limit = 10,
}: JobListForKeywordProps) {
  const query = buildKeywordJobQuery(keyword);

  // TODO (Phase 10):
  // Integrasikan dengan job search engine WA.pro.
  // Saat ini, kita pakai placeholder kosong.
  const jobs: Array<{
    id: string;
    title: string;
    company: string;
    location?: string | null;
    href: string;
  }> = [];

  if (!jobs.length) {
    // Placeholder aman: tidak pernah dead-end
    return (
      <div className="space-y-3">
        <p className="text-sm text-gray-600">
          We&apos;re still wiring this keyword to live remote jobs.
          In the meantime, you can browse all remote opportunities.
        </p>
        <a
          href="/jobs"
          className="inline-flex items-center text-sm font-medium text-blue-600 hover:underline"
        >
          Browse all remote jobs
        </a>

        <p className="text-[11px] text-gray-400 mt-2">
          Debug info (for internal use): primaryToken=
          <span className="font-mono">
            {query.primaryToken ?? "null"}
          </span>
          , intent=
          <span className="font-mono">
            {query.intent ?? "null"}
          </span>
        </p>
      </div>
    );
  }

  // Future state: kalau jobs sudah tersedia
  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {jobs.slice(0, limit).map((job) => (
          <li
            key={job.id}
            className="border border-gray-200 rounded-lg p-3 hover:border-gray-300 transition"
          >
            <a href={job.href} className="block space-y-1">
              <p className="text-sm font-semibold">{job.title}</p>
              <p className="text-xs text-gray-600">
                {job.company}
                {job.location ? ` • ${job.location}` : null}
              </p>
            </a>
          </li>
        ))}
      </ul>

      <a
        href={
          query.primaryToken
            ? `/jobs?q=${encodeURIComponent(query.primaryToken)}`
            : "/jobs"
        }
        className="inline-flex items-center text-sm font-medium text-blue-600 hover:underline"
      >
        View more {keyword.title}
      </a>
    </div>
  );
}
