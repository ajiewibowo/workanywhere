/**
 * Internal Links Helper v1
 *
 * Generates internal link recommendations for role pages.
 * Returns 4-8 relevant internal links (roles + category pages) per role.
 */

import { ProgrammaticRoleSlug } from "../types";
import { getCategoryForProgrammaticRole, JobCategorySlug } from "../job-category-mapping";
import { getSemanticContext } from "@/lib/sandbox/programmatic/semantic/resolver";
import { resolveProgrammaticRole } from "../entity-resolver";

export type RoleInternalLink = {
  slug: string;
  label: string;
  type: "role" | "category" | "generic";
  context?: string;
};

/**
 * Category page mapping - maps JobCategorySlug to display info
 */
const CATEGORY_PAGES: Record<JobCategorySlug, { slug: string; label: string }> = {
  "developer": { slug: "/remote-jobs", label: "All Developer Jobs" },
  "engineering": { slug: "/remote-jobs", label: "All Engineering Jobs" },
  "customer-support": { slug: "/remote-jobs", label: "All Customer Support Jobs" },
  "marketing": { slug: "/remote-jobs", label: "All Marketing Jobs" },
  "product-manager": { slug: "/remote-jobs", label: "All Product Manager Jobs" },
  "sales": { slug: "/remote-jobs", label: "All Sales Jobs" },
  "operations-admin": { slug: "/remote-jobs", label: "All Operations Jobs" },
  "content-copywriting": { slug: "/remote-jobs", label: "All Content & Copywriting Jobs" },
  "executive-assistant": { slug: "/remote-jobs", label: "All Executive Assistant Jobs" },
  "data-analytics": { slug: "/remote-jobs", label: "All Data & Analytics Jobs" },
  "design-creative": { slug: "/remote-jobs", label: "All Design Jobs" },
};

/**
 * Role groups by category - static mapping for quick lookups
 * Each category contains related roles
 */
const ROLE_GROUPS_BY_CATEGORY: Record<string, ProgrammaticRoleSlug[]> = {
  "engineering": [
    "software-engineer",
    "react-developer",
    "frontend-developer",
    "backend-developer",
    "fullstack-developer",
    "nodejs-developer",
    "python-developer",
    "golang-developer",
    "mobile-developer",
    "android-developer",
    "ios-developer",
    "react-native-developer",
    "devops-engineer",
    "cloud-engineer",
    "site-reliability-engineer",
    "infrastructure-engineer",
    "data-engineer",
  ],
  "customer-support": [
    "customer-support",
    "customer-success-manager",
    "data-entry",
    "virtual-assistant",
  ],
  "product-manager": [
    "product-manager",
  ],
  "sales": [
    "sales-representative",
  ],
  "marketing": [
    "marketing-specialist",
    "social-media-manager",
    "copywriter",
  ],
};

/**
 * Get internal links for a role
 * Returns 4-8 relevant links (category pages + related roles)
 */
export async function getInternalLinksForRole(
  roleSlug: string
): Promise<RoleInternalLink[]> {
  const links: RoleInternalLink[] = [];

  try {
    // 1. Get role's category
    const category = getCategoryForProgrammaticRole(roleSlug as ProgrammaticRoleSlug);

    // 2. Add category page link (1 link)
    const categoryPage = CATEGORY_PAGES[category];
    if (categoryPage) {
      links.push({
        slug: categoryPage.slug,
        label: categoryPage.label,
        type: "category",
      });
    }

    // 3. Get related roles from same category (3-6 links)
    const rolesInCategory = ROLE_GROUPS_BY_CATEGORY[category] || [];
    const otherRoles = rolesInCategory.filter((r) => r !== roleSlug);

    // Get semantic context for current role to find best matches
    const currentContext = getSemanticContext(roleSlug);
    const currentSkills = new Set(
      (currentContext?.skills || []).map((s) => s.toLowerCase())
    );

    // Score each role based on shared skills
    const scoredRoles = otherRoles
      .map((slug) => {
        const context = getSemanticContext(slug);
        if (!context) return { slug, score: 0 };

        const targetSkills = context.skills.map((s) => s.toLowerCase());
        const sharedCount = targetSkills.filter((s) => currentSkills.has(s)).length;

        return { slug, score: sharedCount };
      })
      .filter((r) => r.score > 0)
      .sort((a, b) => b.score - a.score);

    // Take top 5-6 related roles
    const topRelatedRoles = scoredRoles.slice(0, 6);

    for (const { slug } of topRelatedRoles) {
      const roleConfig = resolveProgrammaticRole(slug);
      if (roleConfig) {
        links.push({
          slug: roleConfig.path,
          label: roleConfig.label,
          type: "role",
        });
      }
    }

    // 4. If we don't have enough links, add fallback generic links
    if (links.length < 4) {
      const fallbacks: RoleInternalLink[] = [
        {
          slug: "/remote-jobs",
          label: "Browse All Remote Jobs",
          type: "generic",
        },
        {
          slug: "/companies",
          label: "Top Remote Companies",
          type: "generic",
        },
      ];

      for (const fallback of fallbacks) {
        if (links.length >= 4) break;
        if (!links.some((l) => l.slug === fallback.slug)) {
          links.push(fallback);
        }
      }
    }

    // 5. Limit to max 8 links
    return links.slice(0, 8);
  } catch (error) {
    console.error(`[InternalLinks] Error generating links for ${roleSlug}:`, error);

    // Return fallback links on error
    return [
      {
        slug: "/remote-jobs",
        label: "Browse All Remote Jobs",
        type: "generic",
      },
      {
        slug: "/companies",
        label: "Top Remote Companies",
        type: "generic",
      },
    ];
  }
}
