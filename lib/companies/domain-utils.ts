// lib/companies/domain-utils.ts
// Utility functions for extracting and validating company domains

/**
 * Extract domain from URL string
 * - Adds protocol if missing
 * - Strips www. prefix
 * - Validates domain format
 * - Returns null for invalid/blocked domains
 */
export function extractDomainFromUrl(raw?: string | null): string | null {
  if (!raw) return null;

  let url = raw.trim();
  if (!url) return null;

  // Add protocol if missing
  if (!/^https?:\/\//i.test(url)) {
    url = `https://${url}`;
  }

  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase();

    // Remove "www." prefix
    const clean = host.startsWith("www.") ? host.slice(4) : host;

    // Basic validation: must contain a dot and not be localhost
    if (!clean.includes(".")) return null;
    if (/^localhost/.test(clean)) return null;

    // Additional validation: must have valid TLD pattern
    const tldPattern = /\.[a-z]{2,}$/i;
    if (!tldPattern.test(clean)) return null;

    return clean;
  } catch {
    return null;
  }
}

