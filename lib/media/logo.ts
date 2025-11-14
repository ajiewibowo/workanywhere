// lib/media/logo.ts
// Utility for fetching company logos from logo.dev with timeout and validation

import { parseHost } from "@/lib/utils/domain";

const FETCH_TIMEOUT_MS = 5000;
const MAX_RETRIES = 2;
const RETRY_DELAY_MS = 1000;

export type LogoSource = 'logo.dev' | 'google' | 'duckduckgo' | 'generated' | 'none';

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
 * Generate initials from company name or domain
 * - Single word: use first 2 letters
 * - Multiple words: use first letter of first two words
 */
function generateInitials(nameOrDomain: string): string {
  const trimmed = nameOrDomain.trim();
  if (!trimmed) return '??';

  // Split by whitespace
  const parts = trimmed.split(/\s+/);

  if (parts.length === 1) {
    // Single word: use first 2 letters
    const word = parts[0].replace(/[^a-zA-Z0-9]/g, '');
    if (word.length === 0) return trimmed.slice(0, 2).toUpperCase();
    return word.slice(0, 2).toUpperCase();
  }

  const first = parts[0].replace(/[^a-zA-Z0-9]/g, '');
  const second = parts[1].replace(/[^a-zA-Z0-9]/g, '');

  const a = first.charAt(0) || '';
  const b = second.charAt(0) || '';

  const initials = (a + b).toUpperCase();
  return initials || trimmed.slice(0, 2).toUpperCase();
}

/**
 * Pick a consistent color based on a seed string
 * Uses a simple hash to deterministically select from a palette
 */
function pickColorKey(seed: string): string {
  const palette = ['#6366F1', '#0EA5E9', '#F97316', '#10B981', '#EC4899', '#F59E0B'];
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  const idx = Math.abs(hash) % palette.length;
  return palette[idx];
}

/**
 * Build a fallback SVG avatar with initials
 * Returns an SVG string (not a data URL)
 */
function buildFallbackSvg(name: string, domain?: string): string {
  const base = name || domain || 'Company';
  const initials = generateInitials(base);
  const color = pickColorKey(base.toLowerCase());

  // Simple rounded square avatar 128x128
  return `<svg width="128" height="128" viewBox="0 0 128 128" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${base}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${color}" stop-opacity="0.9" />
      <stop offset="100%" stop-color="${color}" stop-opacity="1" />
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="128" height="128" rx="28" fill="url(#bg)" />
  <text x="50%" y="50%" text-anchor="middle" dominant-baseline="central" fill="#FFFFFF" font-family="system-ui, -apple-system, BlinkMacSystemFont, 'Inter', sans-serif" font-size="48" font-weight="600">${initials}</text>
</svg>`;
}

/**
 * Build a fallback data URL containing an SVG avatar
 * This is what gets stored in the database as logo_url
 */
function buildFallbackDataUrl(name: string, domain?: string): string {
  const svg = buildFallbackSvg(name, domain);
  const base64 = Buffer.from(svg, 'utf8').toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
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
 * 3. logo.dev (when both DDG and Google fail)
 * 4. Generated SVG (when all external providers fail)
 *
 * Fallback rules:
 * - logo.dev is ONLY used when BOTH duckduckgo_logo and google_logo are null
 * - logo.dev image must be > 4 KB and valid format (svg, png, ico)
 * - Generated SVG is used as absolute last resort when all providers fail
 * - Generated SVG requires at least a name or domain to create initials
 *
 * Returns first valid image URL or generated SVG, or null if truly hopeless
 */
export async function getCompanyLogoUrl(
  domain: string,
  currentLogoUrl?: string | null,
  name?: string | null
): Promise<LogoResult> {
  // Guard: never fetch logo if parseHost returns null (blocked/invalid)
  const parsedDomain = parseHost(domain);
  if (!parsedDomain) {
    console.log(`[logo] Skipped logo fetch - blocked/invalid domain: ${domain}`);
    // If we have a name, generate fallback even without valid domain
    const trimmedName = name?.trim();
    if (trimmedName) {
      const dataUrl = buildFallbackDataUrl(trimmedName);
      console.log(`[logo] Generated fallback SVG for: ${trimmedName}`);
      return { url: dataUrl, source: 'generated' };
    }
    return { url: null, source: 'none' };
  }

  // Use parsed domain for API calls
  const normalized = normalizeDomain(parsedDomain);
  if (!normalized) {
    console.log(`[logo] Skipped logo fetch - failed to normalize domain: ${parsedDomain}`);
    // If we have a name, generate fallback even without valid domain
    const trimmedName = name?.trim();
    if (trimmedName) {
      const dataUrl = buildFallbackDataUrl(trimmedName);
      console.log(`[logo] Generated fallback SVG for: ${trimmedName}`);
      return { url: dataUrl, source: 'generated' };
    }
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

  // Priority 4: Generate SVG fallback (only if we have a name or domain)
  const baseForFallback = name?.trim() || normalized || null;
  if (baseForFallback) {
    const dataUrl = buildFallbackDataUrl(baseForFallback, normalized);
    console.log(`[logo] Generated fallback SVG for: ${baseForFallback}`);
    return { url: dataUrl, source: 'generated' };
  }

  // Truly hopeless: no name, no domain, no URL
  console.log(`[logo] No valid logo found and no fallback possible for: ${normalized}`);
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
  if (url.startsWith('data:image/svg+xml;base64,')) return 'generated';
  if (url.includes('logo.dev')) return 'logo.dev';
  if (url.includes('google.com/s2/favicons')) return 'google';
  if (url.includes('icons.duckduckgo.com')) return 'duckduckgo';
  return 'none';
}

/**
 * Provider hierarchy ranks (higher is better)
 * logo.dev (3) > duckduckgo (2) > google (1) > generated (0) > none (-1)
 */
const LOGO_SOURCE_RANK: Record<LogoSource, number> = {
  'logo.dev': 3,
  'duckduckgo': 2,
  'google': 1,
  'generated': 0,
  'none': -1,
};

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
 * 4. generated (SVG fallback)
 *
 * Upgrade rules:
 * - Always allow: generated → google/duckduckgo/logo.dev
 * - Always allow: google → duckduckgo, google → logo.dev
 * - Always allow: duckduckgo → logo.dev
 * - Never allow downgrades: logo.dev → anything, duckduckgo → google/generated, google → generated
 */
export function shouldUpdateLogo(currentLogoUrl: string | null | undefined, newLogoUrl: string | null): boolean {
  // No new logo to set
  if (!newLogoUrl) return false;

  // Current is empty - always update
  if (!currentLogoUrl || currentLogoUrl.trim() === '') return true;

  const currentSource = getLogoSource(currentLogoUrl);
  const newSource = getLogoSource(newLogoUrl);

  // Get ranks
  const currentRank = LOGO_SOURCE_RANK[currentSource];
  const newRank = LOGO_SOURCE_RANK[newSource];

  // Only allow upgrades (higher rank)
  if (newRank > currentRank) {
    return true;
  }

  // If same source, update only if URL is different
  if (currentSource === newSource && currentSource !== 'none') {
    return currentLogoUrl !== newLogoUrl;
  }

  // Default: don't update (downgrade not allowed)
  return false;
}
