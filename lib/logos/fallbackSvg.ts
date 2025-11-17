// lib/logos/fallbackSvg.ts
// Shared utility for generating fallback SVG logos with 2-letter initials

/**
 * Generate initials from company name or domain
 * - Single word: use first 2 letters
 * - Multiple words: use first letter of first two words
 */
export function generateInitials(nameOrDomain: string): string {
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
export function pickColorKey(seed: string): string {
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
export function buildFallbackSvg(name: string, domain?: string): string {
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
export function buildFallbackDataUrl(name: string, domain?: string): string {
  const svg = buildFallbackSvg(name, domain);
  const base64 = Buffer.from(svg, 'utf8').toString('base64');
  return `data:image/svg+xml;base64,${base64}`;
}

