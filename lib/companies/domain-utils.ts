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

/**
 * Get company website URL and display label
 * 
 * Priority:
 * 1. website_url (primary source)
 * 2. domain (fallback, prefixed with https://)
 * 
 * @param company - Company object with website_url and/or domain
 * @returns Object with url (clickable) and label (display text), or null if neither exists
 */
export function getCompanyWebsite(company: {
  website_url?: string | null;
  domain?: string | null;
}): { url: string; label: string } | null {
  const websiteUrl = company.website_url;
  const domain = company.domain;

  // URL final yang klik-able
  const url = websiteUrl
    ? websiteUrl
    : domain
    ? `https://${domain}`
    : null;

  if (!url) return null;

  // Label yang ditampilkan (tanpa http/https, tanpa trailing slash)
  const labelRaw = websiteUrl
    ? websiteUrl.replace(/^https?:\/\//, "").replace(/\/$/, "")
    : domain || null;

  if (!labelRaw) return null;

  return { url, label: labelRaw };
}

