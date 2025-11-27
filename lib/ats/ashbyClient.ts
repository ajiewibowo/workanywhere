/**
 * Ashby ATS Client
 * Fetches and normalizes job listings from Ashby ATS
 */

import { fetchWithRetry } from './fetchWithRetry';
import { decodeHtmlEntities, stripHtml, sanitizeJobHtml } from '../html';
import { cleanDescription } from '../text';

export interface AshbyJob {
  id: string;
  title: string;
  descriptionHtml?: string;
  descriptionPlain?: string;
  location?: { name: string };
  jobUrl: string;
  publishedAt: string;
}

export interface AshbyResponse {
  jobs?: AshbyJob[];
  error?: string;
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
 * Fetches and normalizes jobs from Ashby ATS
 * @param baseUrl - Base URL for the Ashby API
 * @returns Array of normalized jobs
 */
export async function fetchAshbyJobs(baseUrl: string): Promise<NormalizedJob[]> {
  try {
    const response = await fetchWithRetry<AshbyResponse>(
      baseUrl,
      {
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; WorkAnywhere/1.0)',
          Accept: 'application/json',
        },
      },
      {
        source: 'ashby',
        maxAttempts: 5,
      }
    );

    if (!response) {
      throw new Error('Invalid Ashby API response: missing data');
    }

    if (response.error) {
      throw new Error(`Ashby API error: ${response.error}`);
    }

    const jobs = response.jobs;

    if (!jobs || !Array.isArray(jobs)) {
      throw new Error('Invalid Ashby API response: expected jobs array');
    }

    const normalized: NormalizedJob[] = [];

    for (const job of jobs) {
      if (!job.title || !job.jobUrl) {
        console.warn(`[Ashby] Skipping job (missing title or jobUrl)`);
        continue;
      }

      const locationName = job.location?.name || null;
      const location = locationName ? decodeHtmlEntities(locationName) : 'Remote';
      const remotePolicy = locationName?.toLowerCase().includes('remote')
        ? 'remote'
        : locationName?.toLowerCase().includes('hybrid')
        ? 'hybrid'
        : null;

      const rawContent = job.descriptionHtml || job.descriptionPlain || '';
      const decodedContent = decodeHtmlEntities(rawContent);
      const sanitizedHtml = sanitizeJobHtml(decodedContent);
      const descriptionText = sanitizedHtml
        ? cleanDescription(stripHtml(sanitizedHtml))
        : cleanDescription(job.descriptionPlain || '');

      const postedAt = parseDate(job.publishedAt);

      normalized.push({
        source_job_id: job.id,
        source_url: job.jobUrl,
        title: decodeHtmlEntities(job.title.trim()),
        location,
        remote_policy: remotePolicy,
        description_html: sanitizedHtml || null,
        description_text: descriptionText,
        posted_at: postedAt,
        employment_type: null,
      });
    }

    return normalized;
  } catch (error) {
    // Handle 404 gracefully
    if (
      error &&
      typeof error === 'object' &&
      'status' in error &&
      error.status === 404
    ) {
      console.warn(`[Ashby] API returned 404, skipping`);
      return [];
    }
    throw error;
  }
}
