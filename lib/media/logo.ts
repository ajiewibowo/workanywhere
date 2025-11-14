// lib/media/logo.ts
// Utility for fetching company logos from logo.dev with timeout and validation

import { parseHost } from "@/lib/utils/domain";

const FETCH_TIMEOUT_MS = 5000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

export type LogoSource = 'logo.dev' | 'google' | 'duckduckgo' | 'none';

export type LogoResult = {
  url: string | null;
  source: LogoSource;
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
 * Get company logo URL with smart fallback logic
 * Priority order:
 * 1. DuckDuckGo icons (primary)
 * 2. Google favicons (fallback)
 * 3. logo.dev (FINAL fallback, only when both DDG and Google are null)
 *
 * Fallback rules:
 * - logo.dev is ONLY used when BOTH duckduckgo_logo and google_logo are null
 * - logo.dev image must be > 4 KB and valid format (svg, png, ico)
 * - Never treat logo.dev as "downgrade"; allow upgrade to logo.dev if no existing logo
 *
 * Returns first valid image URL or null if none found
 */
export async function getCompanyLogoUrl(domain: string, currentLogoUrl?: string | null): Promise<LogoResult> {
  // Guard: never fetch logo if parseHost returns null (blocked/invalid)
  const parsedDomain = parseHost(domain);
  if (!parsedDomain) {
    console.log(`[logo] Skipped logo fetch - blocked/invalid domain: ${domain}`);
    return { url: null, source: 'none' };
  }

  // Use parsed domain for API calls
  const normalized = normalizeDomain(parsedDomain);
  if (!normalized) {
    console.log(`[logo] Skipped logo fetch - failed to normalize domain: ${parsedDomain}`);
    return { url: null, source: 'none' };
  }

  // Build provider URLs
  const googleUrl = `https://www.google.com/s2/favicons?domain=${normalized}&sz=128`;
  const ddgUrl = `https://icons.duckduckgo.com/ip3/${normalized}.ico`;

  // Fetch metadata from both providers
  const [googleMetadata, ddgMetadata] = await Promise.all([
    fetchImageMetadata(googleUrl),
    fetchImageMetadata(ddgUrl),
  ]);

  // Priority 1: Try DuckDuckGo
  if (ddgMetadata.ok) {
    const ddgIsPngOrIco = ddgMetadata.contentType.toLowerCase().includes('png') ||
                          ddgMetadata.contentType.toLowerCase().includes('ico') ||
                          ddgMetadata.contentType.toLowerCase().includes('x-icon');

    if (ddgIsPngOrIco && ddgMetadata.size > 0) {
      console.log(`[logo] DuckDuckGo success: ${normalized} | ${ddgMetadata.size} bytes | ${ddgMetadata.contentType}`);
      return { url: ddgUrl, source: 'duckduckgo' };
    }
  }

  // Priority 2: Try Google
  if (googleMetadata.ok && googleMetadata.size > 0) {
    console.log(`[logo] Google success: ${normalized} | ${googleMetadata.size} bytes | ${googleMetadata.contentType}`);
    return { url: googleUrl, source: 'google' };
  }

  // Priority 3: Try logo.dev as FINAL fallback (only when both DDG and Google failed)
  console.log(`[logo] Fallback to logo.dev triggered: DDG=${ddgMetadata.ok} Google=${googleMetadata.ok}`);

  const apiKey = process.env.LOGO_DEV_API_KEY || '';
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

  // Try each logo.dev candidate
  for (const candidate of logoDevCandidates) {
    try {
      const logoDevMetadata = await fetchImageMetadata(candidate);

      // Validate: must be ok, > 4KB, and acceptable format
      if (!logoDevMetadata.ok) {
        console.log(`[logo] logo.dev skipped - request failed: ${candidate}`);
        continue;
      }

      const MIN_SIZE = 4 * 1024; // 4 KB
      if (logoDevMetadata.size <= MIN_SIZE) {
        console.log(`[logo] logo.dev skipped - file too small (${logoDevMetadata.size} bytes < ${MIN_SIZE} bytes): ${candidate}`);
        continue;
      }

      const contentType = logoDevMetadata.contentType.toLowerCase();
      const isAcceptableFormat = contentType.includes('svg') ||
                                 contentType.includes('png') ||
                                 contentType.includes('ico') ||
                                 contentType.includes('x-icon');

      if (!isAcceptableFormat) {
        console.log(`[logo] logo.dev skipped - unacceptable format (${logoDevMetadata.contentType}): ${candidate}`);
        continue;
      }

      console.log(`[logo] logo.dev success: ${normalized} | ${logoDevMetadata.size} bytes | ${logoDevMetadata.contentType}`);
      return { url: candidate, source: 'logo.dev' };
    } catch (error) {
      console.log(`[logo] logo.dev error: ${candidate} - ${error instanceof Error ? error.message : String(error)}`);
      // Continue to next candidate silently
    }
  }

  // No valid logo found
  console.log(`[logo] No valid logo found for: ${normalized}`);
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
export function getLogoSource(url: string | null | undefined): LogoSource {
  if (!url) return 'none';
  if (url.includes('logo.dev')) return 'logo.dev';
  if (url.includes('google.com/s2/favicons')) return 'google';
  if (url.includes('icons.duckduckgo.com')) return 'duckduckgo';
  return 'none';
}

/**
 * Check if logo_url should be updated
 * Returns true if:
 * - current is NULL/empty (always update)
 * - upgrading is allowed based on provider hierarchy
 *
 * Provider hierarchy (best to worst):
 * 1. logo.dev (SVG, highest quality)
 * 2. duckduckgo (PNG/ICO)
 * 3. google (favicon)
 *
 * Upgrade rules:
 * - Always allow: google → duckduckgo, google → logo.dev, duckduckgo → logo.dev
 * - Never allow: logo.dev → google, logo.dev → duckduckgo, duckduckgo → google
 * - Special case: if newSource is logo.dev and current exists, allow ONLY if current is NOT logo.dev
 */
export function shouldUpdateLogo(currentLogoUrl: string | null | undefined, newLogoUrl: string | null): boolean {
  // No new logo to set
  if (!newLogoUrl) return false;

  // Current is empty - always update
  if (!currentLogoUrl || currentLogoUrl.trim() === '') return true;

  const currentSource = getLogoSource(currentLogoUrl);
  const newSource = getLogoSource(newLogoUrl);

  // Special case: Never overwrite logo.dev with anything
  if (isLogoDevUrl(currentLogoUrl)) {
    return false;
  }

  // Special case: If new is logo.dev, allow upgrade from google or duckduckgo
  if (isLogoDevUrl(newLogoUrl) && !isLogoDevUrl(currentLogoUrl)) {
    return true;
  }

  // Never downgrade from duckduckgo to google
  if (currentSource === 'duckduckgo' && newSource === 'google') {
    return false;
  }

  // Allow upgrade from google to duckduckgo
  if (currentSource === 'google' && newSource === 'duckduckgo') {
    return true;
  }

  // If same source, update (might be different URL)
  if (currentSource === newSource) {
    return currentLogoUrl !== newLogoUrl;
  }

  // Default: don't update
  return false;
}
