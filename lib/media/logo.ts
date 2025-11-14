// lib/media/logo.ts
// Utility for fetching company logos from logo.dev with timeout and validation

import { parseHost } from "@/lib/utils/domain";

const FETCH_TIMEOUT_MS = 5000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

export type LogoResult = {
  url: string | null;
  source: 'logo.dev' | 'google' | 'duckduckgo' | 'none';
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
 * Fetch image metadata (size and content-type)
 * Returns { ok, size, contentType } where size is in bytes
 */
async function fetchImageMetadata(url: string, timeoutMs: number = FETCH_TIMEOUT_MS): Promise<{
  ok: boolean;
  size: number;
  contentType: string;
}> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: 'HEAD',
      signal: controller.signal,
      redirect: 'follow',
    });

    clearTimeout(timeoutId);

    const contentLength = response.headers.get('content-length');
    const contentType = response.headers.get('content-type') || '';
    const size = contentLength ? parseInt(contentLength, 10) : 0;

    return {
      ok: response.ok && contentType.toLowerCase().startsWith('image/') && size > 0,
      size,
      contentType,
    };
  } catch (error) {
    clearTimeout(timeoutId);
    return { ok: false, size: 0, contentType: '' };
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
 * Get company logo URL from logo.dev with DuckDuckGo fallback
 * Priority order:
 * 1. logo.dev (primary) - never downgrade from this
 * 2. Google favicons (fallback)
 * 3. DuckDuckGo icons (fallback) - can upgrade from Google if larger/better quality
 *
 * Note: logo.dev may require an API key. If LOGO_DEV_API_KEY is not set,
 * this will try without auth but may fail.
 *
 * Returns first valid image URL or null if none found
 */
export async function getCompanyLogoUrl(domain: string, currentLogoUrl?: string | null): Promise<LogoResult> {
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

  // Try logo.dev first
  const logoDevCandidates: string[] = [];

  // If we have an API key, try the authenticated endpoint
  if (apiKey) {
    logoDevCandidates.push(`https://img.logo.dev/${normalized}?token=${apiKey}`);
  }

  // Try public endpoints
  logoDevCandidates.push(
    `https://logo.dev/${normalized}`,
    `https://img.logo.dev/${normalized}`
  );

  // Check if current logo is from logo.dev - never downgrade
  const currentIsLogoDev = currentLogoUrl && currentLogoUrl.includes('logo.dev');
  if (currentIsLogoDev) {
    // Already have logo.dev - don't downgrade
    return { url: currentLogoUrl, source: 'logo.dev' };
  }

  // Try logo.dev first
  for (const candidate of logoDevCandidates) {
    try {
      const isValid = await fetchWithRetry(candidate);
      if (isValid) {
        return { url: candidate, source: 'logo.dev' };
      }
    } catch (error) {
      // Continue to next candidate silently
    }
  }

  // logo.dev failed, try Google and DuckDuckGo
  const googleUrl = `https://www.google.com/s2/favicons?domain=${normalized}&sz=128`;
  const ddgUrl = `https://icons.duckduckgo.com/ip3/${normalized}.ico`;

  // Check if current logo is from Google
  const currentIsGoogle = currentLogoUrl && currentLogoUrl.includes('google.com/s2/favicons');

  // Try Google
  const googleMetadata = await fetchImageMetadata(googleUrl);

  // Try DuckDuckGo
  const ddgMetadata = await fetchImageMetadata(ddgUrl);

  // Decision logic:
  // 1. If DuckDuckGo is valid (HTTP 200, content-length > 0)
  // 2. Allow upgrade from Google to DuckDuckGo only if DDG is PNG/ICO and larger
  // 3. Otherwise use Google if valid

  if (ddgMetadata.ok) {
    const ddgIsPngOrIco = ddgMetadata.contentType.toLowerCase().includes('png') ||
                          ddgMetadata.contentType.toLowerCase().includes('ico') ||
                          ddgMetadata.contentType.toLowerCase().includes('x-icon');

    // If current is Google and DDG is larger and PNG/ICO, upgrade
    if (currentIsGoogle && ddgIsPngOrIco && ddgMetadata.size > googleMetadata.size) {
      return { url: ddgUrl, source: 'duckduckgo' };
    }

    // If no current logo or current is not Google, use DDG if it's valid
    if (!currentIsGoogle && ddgIsPngOrIco) {
      return { url: ddgUrl, source: 'duckduckgo' };
    }
  }

  // Fall back to Google if valid
  if (googleMetadata.ok) {
    return { url: googleUrl, source: 'google' };
  }

  // Try DuckDuckGo even if not larger (last resort)
  if (ddgMetadata.ok) {
    return { url: ddgUrl, source: 'duckduckgo' };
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
 * Get source from logo URL
 */
export function getLogoSource(url: string | null | undefined): 'logo.dev' | 'google' | 'duckduckgo' | 'none' {
  if (!url) return 'none';
  if (url.includes('logo.dev')) return 'logo.dev';
  if (url.includes('google.com/s2/favicons')) return 'google';
  if (url.includes('icons.duckduckgo.com')) return 'duckduckgo';
  return 'none';
}

/**
 * Check if logo_url should be updated
 * Returns true if:
 * - current is NULL/empty, or
 * - current is NOT from logo.dev (upgrading from fallback)
 * - Never downgrade from logo.dev to google/duckduckgo
 * - Allow upgrade from google to duckduckgo only if explicitly better
 */
export function shouldUpdateLogo(currentLogoUrl: string | null | undefined, newLogoUrl: string | null): boolean {
  // No new logo to set
  if (!newLogoUrl) return false;

  // Current is empty - always update
  if (!currentLogoUrl || currentLogoUrl.trim() === '') return true;

  const currentSource = getLogoSource(currentLogoUrl);
  const newSource = getLogoSource(newLogoUrl);

  // Never downgrade from logo.dev
  if (currentSource === 'logo.dev' && (newSource === 'google' || newSource === 'duckduckgo')) {
    return false;
  }

  // Never downgrade from duckduckgo to google
  if (currentSource === 'duckduckgo' && newSource === 'google') {
    return false;
  }

  // Allow upgrade from google to duckduckgo
  if (currentSource === 'google' && newSource === 'duckduckgo') {
    return true;
  }

  // Allow upgrade to logo.dev from any source
  if (newSource === 'logo.dev') {
    return true;
  }

  // If same source, update (might be different URL)
  if (currentSource === newSource) {
    return currentLogoUrl !== newLogoUrl;
  }

  // Default: don't update
  return false;
}
