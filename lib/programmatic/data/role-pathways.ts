// lib/programmatic/data/role-pathways.ts

import { getAllRoles } from "@/lib/programmatic/data/roles.config";
import { rolesConfig } from "@/lib/programmatic/data/roles.config";
import * as fs from "fs";
import * as path from "path";

/**
 * Type for enriched role data from JSON files
 */
type EnrichedRoleData = {
  skills_cluster?: {
    hard_skills?: string[];
    soft_skills?: string[];
  };
};

/**
 * Helper to read enriched role data from JSON files
 * Falls back to skill_clusters from rolesConfig if enriched data not found
 */
function getSkillsForRole(roleSlug: string): string[] {
  try {
    // Try to read from enriched JSON first
    const jsonPath = path.join(
      process.cwd(),
      "lib",
      "programmatic",
      "data",
      "role-enriched",
      `${roleSlug}.json`
    );

    if (fs.existsSync(jsonPath)) {
      const data = JSON.parse(
        fs.readFileSync(jsonPath, "utf-8")
      ) as EnrichedRoleData;
      if (data.skills_cluster?.hard_skills) {
        return data.skills_cluster.hard_skills;
      }
    }
  } catch {
    // Silent fail - will try fallback
  }

  // Fallback to rolesConfig skill_clusters
  const roleConfig = rolesConfig[roleSlug];
  if (roleConfig?.skill_clusters) {
    return roleConfig.skill_clusters;
  }

  return [];
}

/**
 * Resolve related roles based on shared skill clusters.
 * - Deterministic
 * - Idempotent
 * - Pure computation (no side effects)
 *
 * @param currentRoleSlug - The slug of the current role
 * @param limit - Maximum number of related roles to return (default: 6)
 * @returns Array of related role slugs sorted by skill overlap
 */
export function getRelatedRolesBySkillOverlap(
  currentRoleSlug: string,
  limit: number = 6
): string[] {
  const roles = getAllRoles();
  const currentSkills = getSkillsForRole(currentRoleSlug);

  if (currentSkills.length === 0) {
    return [];
  }

  // Normalize skills to lowercase for case-insensitive matching
  const currentSkillsSet = new Set(
    currentSkills.map((s) => s.toLowerCase().trim())
  );

  const scored = roles
    .filter((r) => r.slug !== currentRoleSlug)
    .map((r) => {
      const roleSkills = getSkillsForRole(r.slug);

      if (roleSkills.length === 0) {
        return { slug: r.slug, score: 0 };
      }

      let overlap = 0;
      for (const skill of roleSkills) {
        const normalizedSkill = skill.toLowerCase().trim();
        if (currentSkillsSet.has(normalizedSkill)) {
          overlap++;
        }
      }

      return { slug: r.slug, score: overlap };
    })
    .filter((r) => r.score > 0)
    .sort((a, b) => {
      // Sort by score descending
      if (b.score !== a.score) {
        return b.score - a.score;
      }
      // If scores are equal, sort alphabetically for determinism
      return a.slug.localeCompare(b.slug);
    })
    .slice(0, limit);

  return scored.map((r) => r.slug);
}
