import type { ProgrammaticRoleSlug } from "../types";
import { keywordClusters } from "../keyword-clusters";

/**
 * Get search intent keywords for a given role slug
 * Returns an array of keywords/queries users might search for this role
 */
export function getRoleKeywords(slug: ProgrammaticRoleSlug): string[] {
  return keywordClusters[slug] ?? [];
}
