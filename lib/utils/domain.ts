import { parse as parseTldts } from 'tldts';

export const SOCIAL_HOSTS = new RegExp(
  '(linkedin\\.com|facebook\\.com|x\\.com|twitter\\.com|medium\\.com|notion\\.site|substack\\.com|angel\\.co|glassdoor\\.com)$',
  'i'
);

export const AGGREGATOR_HOSTS = new RegExp(
  '(remotive\\.com|weworkremotely\\.com|remoteok\\.com|jobicy\\.com|' +
  '(^|\\.)(jobs\\.lever\\.co|lever\\.co|boards\\.greenhouse\\.io|greenhouse\\.io|ashbyhq\\.com|recruitee\\.com|workable\\.com))$',
  'i'
);

// Combined blocked hosts (aggregators + social media)
export const BLOCKED_HOSTS = new RegExp(
  '(linkedin\\.com|facebook\\.com|x\\.com|twitter\\.com|medium\\.com|notion\\.site|substack\\.com|angel\\.co|glassdoor\\.com|' +
  'remotive\\.com|weworkremotely\\.com|remoteok\\.com|jobicy\\.com|' +
  '(^|\\.)(jobs\\.lever\\.co|lever\\.co|boards\\.greenhouse\\.io|greenhouse\\.io|ashbyhq\\.com|recruitee\\.com|workable\\.com))$',
  'i'
);

/**
 * Check if a host is blocked (aggregator or social media)
 */
export function isBlockedHost(host: string): boolean {
  return BLOCKED_HOSTS.test(host);
}

/**
 * Parse host from URL or host string and extract eTLD+1 using tldts
 * Returns null if blocked or invalid
 */
export function parseHost(urlOrHost: string): string | null {
  if (!urlOrHost) return null;

  // Parse URL/host using tldts
  const parsed = parseTldts(urlOrHost, { detectIp: false, allowPrivateDomains: false });
  
  // Extract hostname (strips protocol, paths, query params)
  const hostname = parsed.hostname;
  if (!hostname) return null;

  const h = hostname.toLowerCase();

  // Check if blocked (aggregator or social)
  if (BLOCKED_HOSTS.test(h)) return null;

  // Extract eTLD+1 (e.g., subdomain.company.co.uk -> company.co.uk)
  const domain = parsed.domain;
  if (!domain) return null;

  // Double-check the extracted domain isn't blocked
  if (BLOCKED_HOSTS.test(domain)) return null;

  return domain;
}

/**
 * Legacy function for backward compatibility
 * Uses parseHost internally but returns raw hostname (not eTLD+1)
 * @deprecated Use parseHost() for eTLD+1 extraction
 */
export function normalizeHost(input?: string | null): string | null {
  if (!input) return null;
  const raw = input
    .replace(/^https?:\/\//i, '')
    .replace(/^www\./i, '')
    .split('/')[0]
    .toLowerCase();

  if (!raw || BLOCKED_HOSTS.test(raw)) return null;

  return raw;
}

export function inferCompanyHostFromJobUrls(src?: string | null, app?: string | null) {
  const parsed = parseHost(src || app || '');
  return parsed;
}

