// lib/media/logo.ts
// Utility for fetching company logos from logo.dev with timeout and validation

import { parseHost } from "@/lib/utils/domain";

const FETCH_TIMEOUT_MS = 5000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

export type LogoResult = {
  url: string | null;
  source: 'logo.dev' | 'google' | 'none';
};

/**
 * Normalize domain: strip protocol, www., paths, query params
 * Example: "https://www.example.com/path?q=1" → "example.com"
 */
export function normalizeDomain(raw: string | null | undefined): string | null {
  if (!raw) return null;

  let domain = raw.trim().toLowerCase();
  if (!domain) return null;

  // Strip protocol
  domain = domain.replace(/^https?:\/\//i, '');

  // Strip www.
  domain = domain.replace(/^www\./i, '');

  // Strip path and query params
  const slashIndex = domain.indexOf('/');
  if (slashIndex !== -1) {
    domain = domain.substring(0, slashIndex);
  }

  const questionIndex = domain.indexOf('?');
  if (questionIndex !== -1) {
    domain = domain.substring(0, questionIndex);
  }

  // Validate: must contain at least one letter and no whitespace
  if (!domain || !/[a-z]/.test(domain) || /\s/.test(domain)) {
    return null;
  }

  return domain;
}

/**
 * Fetch URL with timeout and check if response is a valid image
 * Returns true if:
 * - HTTP status is ok (200-299)
 * - Content-Type starts with "image/"
 */
async function fetchImageOk(url: string, timeoutMs: number = FETCH_TIMEOUT_MS): Promise<boolean> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      // Don't follow redirects automatically - we want to check the final response
      redirect: 'follow',
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      return false;
    }

    const contentType = response.headers.get('content-type') || '';
    return contentType.toLowerCase().startsWith('image/');
  } catch (error) {
    clearTimeout(timeoutId);
    // Network error, timeout, or abort
    return false;
  }
}

/**
 * Attempt to fetch logo with exponential backoff retry
 */
async function fetchWithRetry(url: string, attempt: number = 0): Promise<boolean> {
  const isValid = await fetchImageOk(url);

  if (isValid || attempt >= MAX_RETRIES) {
    return isValid;
  }

  // Exponential backoff: 1s, 2s, 4s
  const delay = RETRY_DELAY_MS * Math.pow(2, attempt);
  await new Promise(resolve => setTimeout(resolve, delay));

  return fetchWithRetry(url, attempt + 1);
}

/**
 * Get company logo URL from logo.dev
 * Logo.dev provides company logos via their API
 * Common formats to try:
 * 1. https://img.logo.dev/{domain}?token={LOGO_DEV_API_KEY}
 * 2. Direct CDN URLs if the service provides them
 *
 * Note: logo.dev may require an API key. If LOGO_DEV_API_KEY is not set,
 * this will try without auth but may fail.
 *
 * Returns first valid image URL or null if none found
 */
export async function getCompanyLogoUrl(domain: string): Promise<LogoResult> {
  // Guard: never fetch logo if parseHost returns null (blocked/invalid)
  const parsedDomain = parseHost(domain);
  if (!parsedDomain) {
    return { url: null, source: 'none' };
  }

  // Use parsed domain for logo.dev API calls
  const normalized = normalizeDomain(parsedDomain);
  if (!normalized) {
    return { url: null, source: 'none' };
  }

  // Get API key from environment (optional)
  const apiKey = process.env.LOGO_DEV_API_KEY || '';

  // Try candidates in order
  const candidates: string[] = [];

  // If we have an API key, try the authenticated endpoint
  if (apiKey) {
    candidates.push(`https://img.logo.dev/${normalized}?token=${apiKey}`);
  }

  // Try public endpoints
  // Note: logo.dev may require API key - set LOGO_DEV_API_KEY in .env
  candidates.push(
    `https://logo.dev/${normalized}`,
    `https://img.logo.dev/${normalized}`,
    // Fallback to Google's favicon service (reliable, free, no auth required)
    `https://www.google.com/s2/favicons?domain=${normalized}&sz=128`,
  );

  for (const candidate of candidates) {
    try {
      const isValid = await fetchWithRetry(candidate);

      if (isValid) {
        // Determine source based on URL
        let source: 'logo.dev' | 'google' | 'none' = 'none';
        if (candidate.includes('logo.dev')) {
          source = 'logo.dev';
        } else if (candidate.includes('google.com/s2/favicons')) {
          source = 'google';
        }
        return { url: candidate, source };
      }
    } catch (error) {
      // Continue to next candidate silently
      // Don't log every failure as it's expected that some will fail
    }
  }

  // No valid logo found
  return { url: null, source: 'none' };
}

/**
 * Check if a logo URL is from logo.dev
 */
export function isLogoDevUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes('logo.dev');
}

/**
 * Check if logo_url should be updated
 * Returns true if:
 * - current is NULL/empty, or
 * - current is NOT from logo.dev (upgrading from fallback)
 * - Never downgrade from logo.dev to google
 */
export function shouldUpdateLogo(currentLogoUrl: string | null | undefined, newLogoUrl: string | null): boolean {
  // No new logo to set
  if (!newLogoUrl) return false;

  // Current is empty - always update
  if (!currentLogoUrl || currentLogoUrl.trim() === '') return true;

  // Prevent downgrade: if current is from logo.dev and new is from google, skip
  if (isLogoDevUrl(currentLogoUrl) && newLogoUrl.includes('google.com/s2/favicons')) {
    return false;
  }

  // Current exists but is NOT from logo.dev - upgrade to logo.dev
  if (!isLogoDevUrl(currentLogoUrl)) return true;

  // Current is already from logo.dev - don't update
  return false;
}
