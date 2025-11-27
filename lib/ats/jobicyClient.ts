/**
 * Jobicy Client
 * Fetches and normalizes job listings from Jobicy API
 */

import { fetchWithRetry } from './fetchWithRetry';
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from '../html';
import { cleanDescription } from '../text';

export interface JobicyJob {
  id: number;
  url: string;
  jobTitle: string;
  companyName: string;
  companyLogo?: string;
  jobIndustry?: string;
  jobType?: string;
  jobGeo?: string;
  jobLevel?: string;
  jobExcerpt?: string;
  jobDescription?: string;
  pubDate?: string;
  annualSalaryMin?: number;
  annualSalaryMax?: number;
  salaryCurrency?: string;
}

export interface JobicyResponse {
  jobs: JobicyJob[];
}

export interface NormalizedJob {
  source_job_id: string | null;
  source_url: string;
  title: string;
  company_name: string;
  location: string | null;
  remote_policy: string | null;
  description_html: string | null;
  description_text: string;
  posted_at: Date | null;
  employment_type: string | null;
}

/**
 * Parse date safely
 */
function parseDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  return isNaN(date.getTime()) ? null : date;
}

/**
 * Fetches and normalizes jobs from Jobicy API
 * @param baseUrl - Base URL for the Jobicy API
 * @returns Array of normalized jobs
 */
export async function fetchJobicyJobs(baseUrl: string): Promise<NormalizedJob[]> {
  const response = await fetchWithRetry<JobicyResponse>(
    baseUrl,
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WorkAnywhere/1.0)',
      },
    },
    {
      source: 'jobicy',
      maxAttempts: 5,
    }
  );

  if (!response || !Array.isArray(response.jobs)) {
    throw new Error('Invalid Jobicy API response: expected jobs array');
  }

  const normalized: NormalizedJob[] = [];

  for (const job of response.jobs) {
    if (!job.jobTitle || !job.url || !job.companyName) {
      console.warn(`[Jobicy] Skipping job (missing title, url, or company)`);
      continue;
    }

    const title = decodeHtmlEntities(job.jobTitle.trim());
    const sourceUrl = job.url;
    const companyName = decodeHtmlEntities(job.companyName.trim());
    const sourceJobId = job.id ? String(job.id) : null;

    // Location: use jobGeo, fallback to "Remote"
    let location: string | null = job.jobGeo?.trim() || null;
    if (!location || location.length === 0) {
      location = 'Remote';
    } else {
      location = decodeHtmlEntities(location);
    }

    // Remote policy: derive from jobGeo
    let remotePolicy: string | null = null;
    const jobGeoLower = job.jobGeo?.toLowerCase() || '';
    if (
      jobGeoLower.includes('remote') ||
      jobGeoLower.includes('anywhere') ||
      jobGeoLower === 'anywhere' ||
      location.toLowerCase().includes('remote') ||
      location.toLowerCase().includes('anywhere')
    ) {
      remotePolicy = 'remote';
    }

    // Description: use jobDescription (HTML)
    const rawContent = job.jobDescription || '';
    const decodedContent = decodeHtmlEntities(rawContent);
    const sanitizedHtml = sanitizeJobHtml(decodedContent);
    const descriptionText = sanitizedHtml
      ? cleanDescription(stripHtml(sanitizedHtml))
      : '';

    const postedAt = parseDate(job.pubDate);

    const normalizedJob: NormalizedJob = {
      source_job_id: sourceJobId,
      source_url: sourceUrl,
      title,
      company_name: companyName,
      location,
      remote_policy: remotePolicy,
      description_html: sanitizedHtml || null,
      description_text: descriptionText,
      posted_at: postedAt,
      employment_type: job.jobType || null,
    };

    // Final validation
    if (!normalizedJob.title || !normalizedJob.source_url || !normalizedJob.company_name) {
      console.warn(`[Jobicy] Skipping job (normalized validation failed)`);
      continue;
    }

    normalized.push(normalizedJob);
  }

  return normalized;
}
