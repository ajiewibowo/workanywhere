/**
 * Work-style badge computation for job cards
 *
 * This module provides heuristic-based badge computation to show work-style
 * characteristics on job listing cards with personality and user-friendly labels.
 */

export type WorkStyleBadgeId =
  | "remote_first"
  | "fully_remote"
  | "hybrid"
  | "global_hiring"
  | "no_timezone_overlap"
  | "async_friendly"
  | "salary";

export interface WorkStyleBadge {
  id: WorkStyleBadgeId;
  label: string;
}

interface JobLike {
  location: string;
  remote_type: string | null;
  is_ats: boolean;
  salary?: string | null;
}

/**
 * Check if a value matches remote-first patterns
 */
function matchesRemoteFirst(value?: string | null): boolean {
  if (!value) return false;
  const normalized = value.toLowerCase().trim();

  return (
    normalized === 'remote' ||
    normalized === 'fully remote' ||
    normalized === 'fully_remote' ||
    normalized === 'remote-first' ||
    normalized === 'remote first' ||
    normalized.includes('remote only') ||
    normalized.includes('100% remote')
  );
}

/**
 * Check if location contains "remote" (more permissive check)
 */
function isRemoteLocation(value?: string | null): boolean {
  if (!value) return false;
  const normalized = value.toLowerCase().trim();
  return normalized.includes('remote');
}

/**
 * Check if a location/region indicates global/worldwide hiring
 */
function isGlobalRegion(value?: string | null): boolean {
  if (!value) return false;
  const normalized = value.toLowerCase().trim();

  return (
    normalized === 'worldwide' ||
    normalized === 'global' ||
    normalized === 'anywhere' ||
    normalized === 'international' ||
    normalized === 'world' ||
    normalized.includes('work from anywhere') ||
    normalized.includes('any location') ||
    normalized.includes('any country')
  );
}

/**
 * Check if location has strict regional restrictions
 */
function hasStrictRegion(location?: string | null): boolean {
  if (!location) return false;
  const normalized = location.toLowerCase().trim();

  // Check for specific country or regional restrictions
  const restrictedPatterns = [
    'us only',
    'usa only',
    'united states only',
    'europe only',
    'eu only',
    'north america only',
    'latam only',
    'asia only',
    'uk only',
    'canada only',
  ];

  // Also check if it's a specific country (not worldwide/global)
  const specificCountries = [
    'united states',
    'canada',
    'united kingdom',
    'germany',
    'france',
    'spain',
    'netherlands',
    'australia',
    'new zealand',
  ];

  // If it mentions specific country but not "worldwide" or "global", it's restricted
  const hasSpecificCountry = specificCountries.some(country =>
    normalized.includes(country) &&
    !isGlobalRegion(location)
  );

  return (
    restrictedPatterns.some(pattern => normalized.includes(pattern)) ||
    hasSpecificCountry
  );
}

/**
 * Check if job is fully remote (based on remote_type)
 */
function isFullyRemote(job: JobLike): boolean {
  return matchesRemoteFirst(job.remote_type);
}

/**
 * Format salary for badge display
 */
function formatSalaryBadge(salary: string): string | null {
  if (!salary || salary.trim().length === 0) return null;

  // If salary is already well-formatted, use it
  const trimmed = salary.trim();

  // Remove any currency symbols and clean up
  const cleaned = trimmed.replace(/[€£]/g, '');

  // If it's a range with dash or "to"
  if (cleaned.includes('–') || cleaned.includes('-') || cleaned.toLowerCase().includes(' to ')) {
    return trimmed; // Return as-is if already formatted
  }

  // Otherwise return as-is with prefix
  return trimmed;
}

/**
 * Compute work-style badges for a job
 * Returns up to 4 badges based on available data
 */
export function getWorkStyleBadges(job: JobLike): WorkStyleBadge[] {
  const badges: WorkStyleBadge[] = [];

  // Normalize strings
  const remoteType = (job.remote_type ?? '').toLowerCase();
  const locationText = (job.location ?? '').toLowerCase();

  // Helper booleans for remote policy detection
  const isRemoteKeyword =
    remoteType.includes('remote') ||
    locationText.includes('remote') ||
    locationText.includes('work from home');

  const isGlobalOrAnywhere =
    remoteType.includes('anywhere') ||
    remoteType.includes('global') ||
    locationText.includes('anywhere') ||
    locationText.includes('global') ||
    locationText.includes('worldwide');

  const isHybridKeyword =
    remoteType.includes('hybrid') ||
    remoteType.includes('flex') ||
    remoteType.includes('flexible') ||
    (remoteType.includes('remote') && (remoteType.includes('office') || remoteType.includes('onsite')));

  // Remote policy badges (mutually exclusive)
  if (isRemoteKeyword && isGlobalOrAnywhere) {
    // Fully remote role (global/anywhere)
    badges.push({
      id: 'fully_remote',
      label: 'Fully remote role',
    });
  } else if (isRemoteKeyword) {
    // Remote-first culture (remote, tapi tidak global/anywhere)
    badges.push({
      id: 'remote_first',
      label: 'Remote-first culture',
    });
  } else if (isHybridKeyword) {
    // Hybrid-friendly
    badges.push({
      id: 'hybrid',
      label: 'Hybrid-friendly',
    });
  }

  // 2) Global hiring
  // Show if location suggests worldwide/global hiring
  if (isGlobalRegion(job.location)) {
    badges.push({
      id: "global_hiring",
      label: "Global hiring"
    });
  }

  // 3) No strict timezone overlap
  // Show if:
  // - Job is global (worldwide hiring) AND
  // - No strict regional restrictions AND
  // - Is ATS verified (higher confidence)
  if (
    isGlobalRegion(job.location) &&
    !hasStrictRegion(job.location) &&
    job.is_ats
  ) {
    badges.push({
      id: "no_timezone_overlap",
      label: "No strict timezone overlap"
    });
  }

  // 4) Async-friendly
  // Show if:
  // - Fully remote AND
  // - Global hiring AND
  // - ATS verified (indicates established remote culture)
  if (
    isFullyRemote(job) &&
    isGlobalRegion(job.location) &&
    job.is_ats
  ) {
    badges.push({
      id: "async_friendly",
      label: "Async-friendly"
    });
  }

  // 5) Salary badge
  // Show if salary data is available
  if (job.salary) {
    const formattedSalary = formatSalaryBadge(job.salary);
    if (formattedSalary) {
      badges.push({
        id: "salary",
        label: formattedSalary
      });
    }
  }

  // Return at most 4 badges to avoid clutter
  // Remove duplicates by id and limit to 4
  const uniqueBadges = Array.from(
    new Map(badges.map(b => [b.id, b])).values()
  );
  return uniqueBadges.slice(0, 4);
}
