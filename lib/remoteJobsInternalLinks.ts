import { remoteJobsConfig, getRemoteJobsConfigBySlug as getConfigBySlug } from "@/lib/remoteJobsConfig";

/**
 * Mapping of related remote job slugs for internal linking
 * Used to create internal link mesh between related skills/categories
 */
export const RELATED_REMOTE_JOB_SLUGS: Record<string, string[]> = {
  // Skills
  javascript: ["developer", "react", "typescript", "nodejs"],
  typescript: ["javascript", "react", "developer", "nodejs"],
  react: ["javascript", "typescript", "frontend", "developer"],
  nodejs: ["javascript", "typescript", "backend", "developer"],
  nextjs: ["react", "javascript", "frontend", "developer"],
  python: ["developer", "backend", "data-analytics"],
  sql: ["postgresql", "data-analytics", "backend"],
  postgresql: ["sql", "backend", "data-analytics"],
  mongodb: ["nodejs", "backend", "developer"],
  aws: ["devops-infrastructure", "backend", "developer"],
  docker: ["kubernetes", "devops-infrastructure", "backend"],
  kubernetes: ["docker", "devops-infrastructure", "backend"],
  figma: ["design-creative", "marketing"],
  seo: ["marketing", "content-copywriting"],
  git: ["developer", "devops-infrastructure"],
  html: ["css", "frontend", "react"],
  css: ["html", "frontend", "react"],
  php: ["developer", "backend"],
  ruby: ["developer", "backend"],
  go: ["developer", "backend", "devops-infrastructure"],
  salesforce: ["sales", "account-management", "customer-relationship-management"],
  outreach: ["sales", "marketing"],
  "account-management": ["sales", "customer-support", "customer-relationship-management"],
  "customer-relationship-management": ["account-management", "customer-support", "sales"],

  // Categories
  developer: ["javascript", "react", "typescript", "backend", "frontend"],
  "design-creative": ["figma", "marketing", "product-manager"],
  "customer-support": ["customer-relationship-management", "account-management"],
  "product-manager": ["design-creative", "developer", "marketing"],
  marketing: ["seo", "content-copywriting", "sales"],
  sales: ["account-management", "outreach", "salesforce"],
  "data-analytics": ["python", "sql", "postgresql"],
  "devops-infrastructure": ["aws", "docker", "kubernetes", "backend"],
  "finance-accounting": ["operations-admin"],
  "hr-recruiting": ["operations-admin"],
  "content-copywriting": ["marketing", "seo"],
  "executive-assistant": ["operations-admin"],
  "operations-admin": ["hr-recruiting", "finance-accounting"],
};

/**
 * Default related slugs to show when slug is not in mapping
 */
export const DEFAULT_RELATED_SLUGS = ["developer", "customer-support", "marketing"];

/**
 * Get related slugs for a given slug
 */
export function getRelatedSlugs(slug: string): string[] {
  return RELATED_REMOTE_JOB_SLUGS[slug] ?? DEFAULT_RELATED_SLUGS;
}

/**
 * Get remote jobs config by slug (re-export from remoteJobsConfig)
 */
export function getRemoteJobsConfigBySlug(slug: string) {
  return getConfigBySlug(slug);
}

/**
 * Helper to convert slug to title case
 */
export function toTitleCase(str: string): string {
  return str
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

