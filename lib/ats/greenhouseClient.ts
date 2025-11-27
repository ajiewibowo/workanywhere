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
 * Normalize Greenhouse job description HTML from various possible fields
 * Greenhouse API can return content in different fields depending on the endpoint
 */
export function getGreenhouseDescriptionHtml(job: any): string | null {
  if (!job) return null;

  // Greenhouse typical fields
  if (typeof job.content === "string" && job.content.trim().length > 0) {
    return job.content;
  }

  if (typeof job.content_html === "string" && job.content_html.trim().length > 0) {
    return job.content_html;
  }

  // Sometimes nested under job_post or similar
  if (job.job_post && typeof job.job_post.content === "string" && job.job_post.content.trim().length > 0) {
    return job.job_post.content;
  }

  return null;
}

/**
 * Safe string helper - converts null/undefined to empty string
 */
function safeString(value: string | null | undefined): string {
  return value ?? "";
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
 * Extract company slug from Greenhouse URL
 * Exported for reuse in fix-greenhouse-config script
 */
export function extractGreenhouseSlug(baseUrl: string): string | null {
  const normalized = safeString(baseUrl).replace(/\/+$/, '');

  // Try to extract slug from boards.greenhouse.io URL
  const boardsMatch = normalized.match(/boards\.greenhouse\.io\/([^\/\?]+)/);
  if (boardsMatch) {
    return boardsMatch[1];
  }

  // Try to extract slug from api.greenhouse.io URL
  const apiMatch = normalized.match(/api\.greenhouse\.io\/v1\/boards\/([^\/\?]+)/);
  if (apiMatch) {
    return apiMatch[1];
  }

  return null;
}

/**
 * Build candidate Greenhouse jobs URLs to try
 * Tries multiple URL patterns to support different Greenhouse configurations
 */
function buildGreenhouseJobsUrlCandidates(baseUrl: string): string[] {
  const normalizedBase = safeString(baseUrl).replace(/\/+$/, ''); // Remove all trailing slashes

  // Extract slug from URL to try API endpoint
  const slug = extractGreenhouseSlug(normalizedBase);

  const candidates: string[] = [];

  // If we have a slug, try API endpoints first (most reliable)
  // Always request content=true for the first API candidate to get full job descriptions
  if (slug) {
    candidates.push(`https://api.greenhouse.io/v1/boards/${slug}/jobs?content=true`);
  }

  // Then try the original base URL variations
  // Note: boards.greenhouse.io returns HTML, not JSON, so these will likely fail
  if (normalizedBase.includes('api.greenhouse.io')) {
    // Already an API URL, try with /jobs suffix
    candidates.push(normalizedBase);
    candidates.push(`${normalizedBase}/jobs`);
  } else if (normalizedBase.includes('boards.greenhouse.io')) {
    // boards.greenhouse.io returns HTML, but try anyway as fallback
    candidates.push(normalizedBase);
    candidates.push(`${normalizedBase}/jobs`);
    candidates.push(`${normalizedBase}/jobs?content=true`);
  } else {
    // Unknown format, try as-is
    candidates.push(normalizedBase);
    candidates.push(`${normalizedBase}/jobs`);
    candidates.push(`${normalizedBase}/jobs?content=true`);
  }

  // Remove duplicates while preserving order
  return Array.from(new Set(candidates));
}

/**
 * Try fetching from multiple URL candidates, returning the first successful response
 */
async function fetchGreenhouseWithFallback(
  baseUrl: string
): Promise<GreenhouseResponse> {
  const candidates = buildGreenhouseJobsUrlCandidates(baseUrl);

  let lastError: Error | null = null;
  let lastStatus: number | null = null;
  let lastTriedUrl: string | null = null;

  for (const url of candidates) {
    try {
      console.log(`  🔍 [greenhouse] Trying URL: ${url}`);

      const response = await fetchWithRetry<GreenhouseResponse>(
        url,
        {
          headers: {
            'User-Agent': 'Mozilla/5.0 (compatible; WorkAnywhere/1.0)',
          },
        },
        {
          source: 'greenhouse',
          maxAttempts: 2, // Reduce attempts per URL since we have multiple candidates
        }
      );

      // If we get here, the fetch was successful (2xx status)
      if (response && Array.isArray(response.jobs)) {
        console.log(`  ✅ [greenhouse] Successfully fetched from: ${url}`);
        return response;
      }

      // Response format is invalid, try next candidate
      console.log(`  ⚠️ [greenhouse] Invalid response format from: ${url}`);
      lastTriedUrl = url;

    } catch (error) {
      // Extract status code from error message if available
      const errorMsg = error instanceof Error ? error.message : String(error);
      const statusMatch = errorMsg.match(/HTTP (\d+):/);
      if (statusMatch) {
        lastStatus = parseInt(statusMatch[1], 10);
      }

      lastError = error instanceof Error ? error : new Error(String(error));
      lastTriedUrl = url;

      console.log(`  ⚠️ [greenhouse] Failed to fetch from ${url}: ${errorMsg}`);

      // Continue to next candidate
      continue;
    }
  }

  // All candidates failed
  const statusInfo = lastStatus ? ` (lastStatus=${lastStatus})` : '';
  const urlInfo = lastTriedUrl ? ` (lastTriedUrl=${lastTriedUrl})` : '';
  throw new Error(
    `All Greenhouse job URLs failed for baseUrl=${baseUrl}${statusInfo}${urlInfo}` +
    (lastError ? `: ${lastError.message}` : '')
  );
}

/**
 * Fetches and normalizes jobs from Greenhouse ATS
 * @param baseUrl - Base URL for the Greenhouse board
 * @returns Array of normalized jobs
 */
export async function fetchGreenhouseJobs(baseUrl: string): Promise<NormalizedJob[]> {
  const response = await fetchGreenhouseWithFallback(baseUrl);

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
    const locationSafe = safeString(location);
    const locationLower = locationSafe.toLowerCase();
    const remotePolicy = locationLower.includes('remote')
      ? 'remote'
      : locationLower.includes('hybrid')
      ? 'hybrid'
      : null;

    // Use helper to normalize description from various possible fields
    const rawContent = getGreenhouseDescriptionHtml(job);
    const decodedContent = rawContent ? decodeHtmlEntities(rawContent) : '';
    const sanitizedHtml = decodedContent ? sanitizeJobHtml(decodedContent) : null;
    const descriptionText = sanitizedHtml
      ? cleanDescription(stripHtml(sanitizedHtml))
      : '';
    
    // Log warning if job has no description after normalization
    if (!sanitizedHtml) {
      console.warn(`[greenhouse] Job ${job.id} (${job.title}) has no description_html after normalization`);
    }

    const postedAt = parseDate(job.updated_at || job.created_at);

    normalized.push({
      source_job_id: String(job.id),
      source_url: safeString(job.absolute_url),
      title: decodeHtmlEntities(safeString(job.title).trim()),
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
