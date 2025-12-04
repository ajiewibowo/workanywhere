// lib/programmatic/job-recommendations.ts
import 'server-only';

// NOTE: Kita cuma IMPORT getJobs, TIDAK mengubah lib/jobs.ts
// Sesuaikan path kalau beda di codebase lo.
import { getJobs } from '@/lib/jobs';

export type ToolContextType =
  | 'job_title_normalizer'
  | 'resume_keyword_extractor'
  | 'remote_savings_calculator'
  | 'time_zone_overlap';

export interface ToolCtaContext {
  type: ToolContextType;
  title: string;
  /**
   * Untuk Normalizer: hasil job title yang sudah dinormalisasi
   * Contoh: "Remote Customer Support Specialist"
   */
  normalizedTitle?: string;
  /**
   * Untuk Resume Keyword Extractor: daftar skill / keyword utama
   */
  skills?: string[];
  /**
   * Untuk Time Zone Overlap: region / kombinasi timezone
   * Contoh: ["US", "Europe"], ["APAC", "US"]
   */
  timezoneRegions?: string[];
  /**
   * Untuk Savings Calculator: total savings per year (USD)
   * Bisa dipakai buat men-trigger high-paying jobs
   */
  savingsPerYearUsd?: number;
}

export interface RecommendedJob {
  id: string;
  title: string;
  company: string;
  location?: string;
  url: string;
  source?: string;
}

interface GetRecommendedJobsOptions {
  limit?: number;
}

/**
 * Helper: bikin query string yang aman.
 */
function buildSearchQueryFromContext(context: ToolCtaContext): string {
  switch (context.type) {
    case 'job_title_normalizer': {
      // Sumber string bisa dari normalizedTitle dulu, kalau tidak ada pakai title tool.
      const source =
        (typeof context.normalizedTitle === 'string' && context.normalizedTitle) ||
        (typeof context.title === 'string' && context.title) ||
        '';

      if (source) {
        const firstWord = source.split(/\s+/)[0];
        if (firstWord) {
          // Tambah kata "remote" biar tetap relevan, tapi tetap pendek.
          return `${firstWord} remote`;
        }
      }

      return 'remote jobs';
    }

    case 'resume_keyword_extractor': {
      const skills = context.skills ?? [];
      if (skills.length > 0) {
        const primary = skills[0];
        // 1 keyword utama + "remote" → simple dan fleksibel.
        return `${primary} remote`;
      }
      return 'remote jobs';
    }

    case 'remote_savings_calculator': {
      // Untuk sekarang, pakai query yang sangat umum dan aman.
      // Tujuannya: tingkatkan peluang getJobs mengembalikan hasil.
      return 'remote jobs';
    }

    case 'time_zone_overlap': {
      const regions = context.timezoneRegions ?? [];

      if (regions.length > 0) {
        // Contoh hasil: "US Europe remote"
        // Ini lebih "token-based" dan fleksibel buat search.
        return `${regions.join(' ')} remote`;
      }

      return 'remote jobs';
    }

    default:
      return 'remote jobs';
  }
}

/**
 * Helper: map raw job dari getJobs ke RecommendedJob yang aman.
 * Kita buat sangat defensif biar tidak pecah kalau shape data beda.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRawJobToRecommended(job: any, fallbackUrl: string): RecommendedJob | null {
  if (!job) return null;

  const id =
    (typeof job.id === 'string' && job.id) ||
    (typeof job.id === 'number' && String(job.id)) ||
    (typeof job.remote_job_id === 'string' && job.remote_job_id) ||
    undefined;

  const title =
    (typeof job.title === 'string' && job.title) ||
    (typeof job.job_title === 'string' && job.job_title) ||
    '';

  const company =
    (typeof job.company === 'string' && job.company) ||
    (typeof job.company_name === 'string' && job.company_name) ||
    (typeof job.employer_name === 'string' && job.employer_name) ||
    'Remote company';

  const location =
    (typeof job.location === 'string' && job.location) ||
    (typeof job.country === 'string' && job.country) ||
    undefined;

  // Kalau data job sudah punya URL sendiri, pakai itu.
  const url =
    (typeof job.url === 'string' && job.url) ||
    (typeof job.apply_url === 'string' && job.apply_url) ||
    fallbackUrl;

  if (!title) {
    return null;
  }

  return {
    id: id ?? `${title}-${company}`,
    title,
    company,
    location,
    url,
    source: job.source ?? undefined,
  };
}

/**
 * Core function:
 * Ambil recommended jobs berbasis konteks tool.
 * - pure server-side
 * - aman kalau getJobs berubah shape
 */
export async function getRecommendedJobs(
  context: ToolCtaContext,
  options: GetRecommendedJobsOptions = {},
): Promise<RecommendedJob[]> {
  const limit = options.limit ?? 5;
  const searchQuery = buildSearchQueryFromContext(context);

  // Fallback URL yang selalu valid:
  // semua job minimal bisa diarahkan ke /jobs?q=...
  const fallbackUrl = `/jobs?q=${encodeURIComponent(searchQuery)}`;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let jobs: any[] = [];

  try {
    // NOTE:
    // getJobs tidak punya param limit, kita ambil page 1 saja
    // dan slice di client side
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any = await getJobs({
      searchQuery,
      page: 1,
    });

    if (Array.isArray(result)) {
      jobs = result;
    } else if (Array.isArray(result?.jobs)) {
      jobs = result.jobs;
    }
  } catch (error) {
    console.error('[getRecommendedJobs] Failed to fetch jobs:', error);
    return [];
  }

  const mapped = jobs
    .map((job) => mapRawJobToRecommended(job, fallbackUrl))
    .filter((j): j is RecommendedJob => j !== null);

  return mapped.slice(0, limit);
}
