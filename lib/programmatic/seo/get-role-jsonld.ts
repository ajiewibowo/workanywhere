import { buildRoleJsonLd } from "./jsonld/role-jsonld";

export type RoleJsonLdInput = {
  slug: string;
  title: string;
  description: string;
  skills: string[];
  salaryMin?: number;
  salaryMax?: number;
  currency?: string; // default "USD"
  remoteFriendly?: boolean;
  categoryLabel?: string; // e.g. "Software Engineering"
};

/**
 * Generate JSON-LD structured data for a role page
 * Uses the new modular JSON-LD engine with @graph structure
 *
 * Returns a structured data object containing:
 * - BreadcrumbList for navigation
 * - Occupation schema for role details
 * - JobPosting aggregate for salary and openings
 * - FAQPage for common questions
 */
export function getRoleJsonLd(input: RoleJsonLdInput): any {
  const {
    slug,
    title,
    description,
    skills,
    salaryMin,
    salaryMax,
    currency = "USD",
    remoteFriendly = true,
    categoryLabel,
  } = input;

  // Map input to new engine parameters
  return buildRoleJsonLd({
    role: title,
    description,
    skills,
    coreTech: skills.slice(0, 3), // Use top 3 skills as core tech
    seniority: categoryLabel ?? "Software Engineering",
    remoteFriendly,
    salary: {
      min: salaryMin ?? 60000,
      max: salaryMax ?? 150000,
    },
    jobCount: 0, // Will be enhanced with real data later
  });
}
