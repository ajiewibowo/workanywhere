// lib/media/logo.ts
// Logo Pipeline V3: Efficient logo fetching with remotive priority
// Utility for fetching company logos with timeout and validation

import { parseHost } from "@/lib/utils/domain";

const FETCH_TIMEOUT_MS = 5000;

export type LogoSource = 'remotive' | 'google' | 'fallback' | 'none';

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
 * Check if a logo URL is from remotive
 */
function isRemotiveLogo(url: string | null | undefined): boolean {
  if (!url) return false;
  return url.includes("remotive.com") && url.includes("/job/") && url.includes("/logo");
}

/**
 * Check if logo URL is from Supabase Storage (manual upload)
 * Manual logos are uploaded via /api/admin/upload-company-logo
 */
export function isSupabaseManualLogo(url?: string | null): boolean {
  if (!url) return false;
  return url.includes('/storage/v1/object/public/company-logos/');
}

/**
 * Check if logo URL is a fallback logo (generated SVG, Google favicon, or Remotive)
 * Fallback logos can be overwritten by better sources
 */
export function isFallbackLogo(url?: string | null): boolean {
  if (!url) return false;

  const lower = url.toLowerCase();

  // Generated SVG data URL
  if (lower.startsWith('data:image/svg+xml')) return true;
  
  // Google favicon
  if (lower.startsWith('https://www.google.com/s2/favicons')) return true;
  
  // Remotive logo
  if (lower.includes('remotive.com') && lower.includes('logo')) return true;

  return false;
}

/**
 * Check if logo URL is a manual logo (not a fallback)
 * Manual logos should NEVER be overwritten by fallback sources
 */
export function isManualLogo(url?: string | null): boolean {
  if (!url) return false;
  
  // Supabase Storage manual upload
  if (isSupabaseManualLogo(url)) return true;
  
  // Any URL that is NOT a fallback is considered manual
  if (!isFallbackLogo(url)) return true;
  
  return false;
}

/**
 * Get company logo URL with Logo Pipeline V3 fallback logic
 * Priority order:
 * 1. Remotive-hosted logos (if current logo_url matches remotive pattern)
 * 2. Google S2 favicon (with >500 bytes validation)
 * 3. Generated SVG fallback (when all external providers fail)
 *
 * Fallback rules:
 * - Remotive logos are trusted if logo_url matches remotive.com/job/.../logo pattern
 * - Google favicons must be >500 bytes and valid MIME type (image/png or image/x-icon)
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
  // Early domain validation
  const parsedDomain = parseHost(domain);
  if (!parsedDomain) {
    console.log(`[logo] Skipped logo fetch - blocked/invalid domain: ${domain}`);
    // If we have a name, generate fallback even without valid domain
    const trimmedName = name?.trim();
    if (trimmedName) {
      const dataUrl = buildFallbackDataUrl(trimmedName);
      console.log(`[logo] fallback SVG: ${trimmedName}`);
      return { url: dataUrl, source: 'fallback' };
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
      console.log(`[logo] fallback SVG: ${trimmedName}`);
      return { url: dataUrl, source: 'fallback' };
    }
    return { url: null, source: 'none' };
  }

  // Priority 1: Check if current logo is from remotive
  if (currentLogoUrl && isRemotiveLogo(currentLogoUrl)) {
    // Validate remotive logo is still accessible
    const remotiveMetadata = await fetchImageMetadata(currentLogoUrl);
    if (remotiveMetadata.ok) {
      console.log(`[logo] remotive success: ${normalized}`);
      return { url: currentLogoUrl, source: 'remotive' };
    }
  }

  // Priority 2: Try Google S2 favicon with size validation
  const googleUrl = `https://www.google.com/s2/favicons?domain=${normalized}&sz=128`;
  const googleMetadata = await fetchImageMetadata(googleUrl);

  if (googleMetadata.ok) {
    // Validate: must be >500 bytes and valid MIME type
    const MIN_SIZE_BYTES = 500;
    const isValidMime = googleMetadata.contentType.toLowerCase().includes("image/png") ||
                        googleMetadata.contentType.toLowerCase().includes("image/x-icon");

    if (googleMetadata.size > MIN_SIZE_BYTES && isValidMime) {
      console.log(`[logo] google success: ${normalized} | ${googleMetadata.size} bytes | ${googleMetadata.contentType}`);
      return { url: googleUrl, source: 'google' };
    } else {
      if (googleMetadata.size <= MIN_SIZE_BYTES) {
        console.log(`[logo] google rejected: too small (${googleMetadata.size} bytes)`);
      }
      if (!isValidMime) {
        console.log(`[logo] google rejected: invalid mime (${googleMetadata.contentType})`);
      }
    }
  }

  // Priority 3: Generate SVG fallback (only if we have a name or domain)
  const baseForFallback = name?.trim() || normalized || null;
  if (baseForFallback) {
    const dataUrl = buildFallbackDataUrl(baseForFallback, normalized);
    console.log(`[logo] fallback SVG: ${baseForFallback}`);
    return { url: dataUrl, source: 'fallback' };
  }

  // Truly hopeless: no name, no domain, no URL
  console.log(`[logo] No valid logo found and no fallback possible for: ${normalized}`);
  return { url: null, source: 'none' };
}

/**
 * Get source from logo URL
 */
export function getLogoSource(url: string | null | undefined): LogoSource {
  if (!url) return 'none';
  if (url.startsWith('data:image/svg+xml;base64,')) return 'fallback';
  if (url.includes('remotive.com') && url.includes('/job/') && url.includes('/logo')) return 'remotive';
  if (url.includes('google.com/s2/favicons')) return 'google';
  return 'none';
}

/**
 * Infer logo_source value for database from logo URL
 * Returns database-compatible values: 'google' | 'remotive' | 'generated' | null
 */
export function inferLogoSourceFromUrl(url: string | null): 'google' | 'remotive' | 'generated' | null {
  if (!url) return null;

  // Remotive
  if (url.includes('remotive.com') && url.includes('/job/') && url.includes('/logo')) {
    return 'remotive';
  }

  // Google favicon
  if (url.startsWith('https://www.google.com/s2/favicons') || url.includes('google.com/s2/favicons')) {
    return 'google';
  }

  // Fallback SVG data URL
  if (url.startsWith('data:image/svg+xml;base64,')) {
    return 'generated';
  }

  // Unknown / legacy
  return null;
}

/**
 * Provider hierarchy ranks (higher is better)
 * remotive (3) > google (2) > fallback (1) > none (0)
 */
const LOGO_SOURCE_RANK: Record<LogoSource, number> = {
  'remotive': 3,
  'google': 2,
  'fallback': 1,
  'none': 0,
};

/**
 * Check if logo_url should be updated
 * Returns true if:
 * - current is NULL/empty (always update)
 * - upgrading is allowed based on provider hierarchy
 *
 * Provider hierarchy (best to worst):
 * 1. remotive (hosted logos, highest quality)
 * 2. google (favicon)
 * 3. fallback (SVG generated)
 *
 * Upgrade rules:
 * - Always allow: fallback → google/remotive
 * - Always allow: google → remotive
 * - Never allow downgrades: remotive → anything, google → fallback
 * - NEVER overwrite manual logos (Supabase Storage or any non-fallback URL)
 */
export function shouldUpdateLogo(currentLogoUrl: string | null | undefined, newLogoUrl: string | null): boolean {
  // No new logo to set
  if (!newLogoUrl) return false;

  // Current is empty - always update
  if (!currentLogoUrl || currentLogoUrl.trim() === '') return true;

  // CRITICAL: Never overwrite manual logos (Supabase Storage or any non-fallback URL)
  if (isManualLogo(currentLogoUrl)) {
    return false;
  }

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
