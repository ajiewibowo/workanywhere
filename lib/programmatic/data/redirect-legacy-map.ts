/**
 * Legacy URL to Canonical URL Redirect Mapping
 *
 * Maps old /remote-jobs/{slug} paths to new canonical URLs
 * Used for redirects and link cleanup
 */

export const legacyRedirectMap = {
  // Category-based legacy URLs - now using q= for normalized search
  "remote-engineering-jobs": "/jobs?q=engineering",
  "remote-developer-jobs": "/jobs?q=developer",
  "remote-customer-support-jobs": "/jobs?q=customer-support",
  "remote-sales-jobs": "/jobs?q=sales",
  "remote-marketing-jobs": "/jobs?q=marketing",
  "remote-design-jobs": "/jobs?q=design",
  "remote-product-jobs": "/jobs?q=product",
  "remote-finance-jobs": "/jobs?q=finance",
  "remote-hr-jobs": "/jobs?q=hr",
  "remote-legal-jobs": "/jobs?q=legal",
  "remote-operations-jobs": "/jobs?q=operations",
  "remote-data-jobs": "/jobs?q=data",
  "remote-content-jobs": "/jobs?q=content",
  "remote-writing-jobs": "/jobs?q=writing",
  "remote-accounting-jobs": "/jobs?q=accounting",
  "remote-consulting-jobs": "/jobs?q=consulting",
  "remote-recruiting-jobs": "/jobs?q=recruiting",
  "remote-business-development-jobs": "/jobs?q=business-development",
  "remote-project-management-jobs": "/jobs?q=project-management",
  "remote-qa-jobs": "/jobs?q=qa",
  "remote-devops-jobs": "/jobs?q=devops",
  "remote-security-jobs": "/jobs?q=security",
  "remote-analytics-jobs": "/jobs?q=analytics",
  "remote-research-jobs": "/jobs?q=research",
  "remote-education-jobs": "/jobs?q=education",

  // Skill-based legacy URLs - now using q= for normalized search
  "remote-react-jobs": "/jobs?q=react",
  "remote-python-jobs": "/jobs?q=python",
  "remote-javascript-jobs": "/jobs?q=javascript",
  "remote-nodejs-jobs": "/jobs?q=nodejs",
  "remote-typescript-jobs": "/jobs?q=typescript",
  "remote-java-jobs": "/jobs?q=java",
  "remote-golang-jobs": "/jobs?q=golang",
  "remote-ruby-jobs": "/jobs?q=ruby",
  "remote-php-jobs": "/jobs?q=php",
  "remote-aws-jobs": "/jobs?q=aws",
  "remote-kubernetes-jobs": "/jobs?q=kubernetes",
  "remote-docker-jobs": "/jobs?q=docker",
} as const;

/**
 * Get canonical redirect target for a legacy slug
 * @param slug - Legacy slug (e.g., "remote-engineering-jobs")
 * @returns Canonical URL or null if no mapping exists
 */
export function getRedirectTarget(slug: string): string | null {
  return legacyRedirectMap[slug as keyof typeof legacyRedirectMap] ?? null;
}

/**
 * Check if a slug is a legacy URL that needs redirect
 * @param slug - URL slug to check
 * @returns true if slug is in legacy map
 */
export function isLegacySlug(slug: string): boolean {
  return slug in legacyRedirectMap;
}

/**
 * Get all legacy slugs
 * @returns Array of all legacy slug keys
 */
export function getAllLegacySlugs(): string[] {
  return Object.keys(legacyRedirectMap);
}
