/**
 * Greenhouse ATS Client
 * Fetches and normalizes job listings from Greenhouse ATS
 */

import { fetchWithRetry } from './fetchWithRetry';
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from '../html';
import { cleanDescription } from '../text';

export interface GreenhouseJob {
  id: number;
  absolute_url: string;
  title: string;
  location?: { name: string };
  content?: string;
  updated_at?: string;
  created_at?: string;
  departments?: Array<{ name: string }>;
}

export interface GreenhouseResponse {
  jobs: GreenhouseJob[];
}

export interface NormalizedJob {
  source_job_id: string;
  source_url: string;
  title: string;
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
 * Build Greenhouse jobs URL with content parameter
 */
function buildGreenhouseJobsUrl(baseUrl: string): string {
  const normalizedBase = baseUrl.replace(/\/$/, '');
  return `${normalizedBase}/jobs?content=true`;
}

/**
 * Fetches and normalizes jobs from Greenhouse ATS
 * @param baseUrl - Base URL for the Greenhouse board
 * @returns Array of normalized jobs
 */
export async function fetchGreenhouseJobs(baseUrl: string): Promise<NormalizedJob[]> {
  const jobsUrl = buildGreenhouseJobsUrl(baseUrl);

  const response = await fetchWithRetry<GreenhouseResponse>(
    jobsUrl,
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; WorkAnywhere/1.0)',
      },
    },
    {
      source: 'greenhouse',
      maxAttempts: 5,
    }
  );

  if (!response || !Array.isArray(response.jobs)) {
    throw new Error('Invalid Greenhouse API response: expected jobs array');
  }

  const normalized: NormalizedJob[] = [];

  for (const job of response.jobs) {
    if (!job.title || !job.absolute_url) {
      console.warn(`[Greenhouse] Skipping job (missing title or url)`);
      continue;
    }

    const location = job.location?.name || null;
    const remotePolicy = location?.toLowerCase().includes('remote')
      ? 'remote'
      : location?.toLowerCase().includes('hybrid')
      ? 'hybrid'
      : null;

    const rawContent = job.content || '';
    const decodedContent = decodeHtmlEntities(rawContent);
    const sanitizedHtml = sanitizeJobHtml(decodedContent);
    const descriptionText = sanitizedHtml
      ? cleanDescription(stripHtml(sanitizedHtml))
      : '';

    const postedAt = parseDate(job.updated_at || job.created_at);

    normalized.push({
      source_job_id: String(job.id),
      source_url: job.absolute_url,
      title: decodeHtmlEntities(job.title.trim()),
      location: location ? decodeHtmlEntities(location) : null,
      remote_policy: remotePolicy,
      description_html: sanitizedHtml || null,
      description_text: descriptionText,
      posted_at: postedAt,
      employment_type: null,
    });
  }

  return normalized;
}
