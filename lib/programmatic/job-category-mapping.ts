import type { ProgrammaticRoleSlug } from "./types";

/**
 * WA.pro category slugs that exist in the jobs.categories array column
 * These match the category slugs from remoteJobsConfig
 */
export type JobCategorySlug =
  | "developer"
  | "engineering"
  | "customer-support"
  | "marketing"
  | "product-manager"
  | "sales"
  | "operations-admin"
  | "content-copywriting"
  | "executive-assistant"
  | "data-analytics"
  | "design-creative";

/**
 * Maps a programmatic role slug to a WA.pro category slug
 * Used to fetch real jobs from Supabase for featured jobs sections
 */
export function getCategoryForProgrammaticRole(
  roleSlug: ProgrammaticRoleSlug
): JobCategorySlug {
  switch (roleSlug) {
    case "software-engineer":
      return "engineering"; // FIX: main engineering category

    case "customer-support":
    case "customer-success-manager":
      return "customer-support";

    case "product-manager":
      return "product-manager";

    case "sales-representative":
      return "sales";

    case "marketing-specialist":
    case "social-media-manager":
      return "marketing";

    // Temporary aliases (minjem kategori yang rame)
    case "copywriter":
      return "marketing";

    case "data-entry":
    case "virtual-assistant":
      return "customer-support";

    default:
      // Fallback to a safe category that likely has jobs
      return "engineering";
  }
}

