// lib/programmatic/data/role-insights-fallbacks.ts
/**
 * Category-based fallback data for ROLE_INSIGHTS_DATA normalization
 * 
 * Ensures all canonical roles have minimum required data:
 * - Salary ranges
 * - Core skills (min 5)
 * - Related roles/pathways (min 3)
 * - Market trends
 * 
 * Applied only when real data is missing (non-destructive).
 */

import type { RoleCategory } from "@/lib/programmatic/role-factory/ProgrammaticRoleConfig";
import { CANONICAL_ROLE_SLUG_SET } from "./roles.config";
import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";
import { getCanonicalRoleMetadata } from "@/lib/programmatic/role/canonicalRoleRegistry";

/**
 * Category-based salary ranges (USD/year)
 * Used when metrics and static salary are unavailable
 */
export const CATEGORY_SALARY_RANGES: Record<RoleCategory, { low: number; high: number }> = {
  "software-engineering": { low: 80000, high: 180000 },
  "data": { low: 70000, high: 150000 },
  "ai-ml": { low: 100000, high: 200000 },
  "infra": { low: 90000, high: 190000 },
  "security": { low: 95000, high: 180000 },
  "product": { low: 85000, high: 170000 },
  "design": { low: 65000, high: 130000 },
  "marketing": { low: 50000, high: 110000 },
  "growth": { low: 60000, high: 130000 },
  "customer-success": { low: 60000, high: 120000 },
  "support": { low: 40000, high: 80000 },
  "operations": { low: 65000, high: 130000 },
  "bizops": { low: 70000, high: 140000 },
  "sales": { low: 50000, high: 120000 },
  "finance": { low: 55000, high: 110000 },
  "people-hr": { low: 50000, high: 100000 },
  "other": { low: 35000, high: 70000 },
};

/**
 * Category-based default skills
 * Minimum 5 skills per category
 */
export const CATEGORY_SKILLS: Record<RoleCategory, string[]> = {
  "software-engineering": [
    "APIs",
    "Cloud Platforms",
    "Testing & QA",
    "System Design",
    "Version Control",
    "Code Review",
    "Agile Methodologies",
    "Problem Solving",
  ],
  "data": [
    "SQL",
    "Data Analysis",
    "Data Visualization",
    "Statistical Analysis",
    "Database Design",
    "ETL Processes",
    "Business Intelligence",
  ],
  "ai-ml": [
    "Machine Learning",
    "Python",
    "Data Science",
    "Model Training",
    "Neural Networks",
    "Deep Learning",
    "MLOps",
  ],
  "infra": [
    "Cloud Infrastructure",
    "CI/CD",
    "Automation",
    "Monitoring",
    "System Reliability",
    "Infrastructure as Code",
    "Networking",
  ],
  "security": [
    "Security Best Practices",
    "Threat Analysis",
    "Security Auditing",
    "Compliance",
    "Incident Response",
    "Security Architecture",
  ],
  "product": [
    "Product Strategy",
    "Roadmapping",
    "User Research",
    "Analytics",
    "Stakeholder Management",
    "Agile",
    "Product Discovery",
  ],
  "design": [
    "User Research",
    "Wireframing",
    "Prototyping",
    "Design Systems",
    "Usability Testing",
    "Visual Design",
    "Interaction Design",
  ],
  "marketing": [
    "Digital Marketing",
    "Content Creation",
    "SEO",
    "Analytics",
    "Campaign Management",
    "Social Media",
    "Email Marketing",
  ],
  "growth": [
    "Growth Strategy",
    "A/B Testing",
    "Analytics",
    "User Acquisition",
    "Retention",
    "Experimentation",
    "Data Analysis",
  ],
  "customer-success": [
    "Customer Relations",
    "Account Management",
    "Retention",
    "Onboarding",
    "Analytics",
    "Communication",
    "Problem Solving",
  ],
  "support": [
    "Customer Service",
    "Help Desk",
    "Communication",
    "Problem Solving",
    "Documentation",
    "Ticketing Systems",
    "Remote Support",
  ],
  "operations": [
    "Process Optimization",
    "Operations Management",
    "Project Management",
    "Analytics",
    "Efficiency",
    "Process Documentation",
    "Stakeholder Management",
  ],
  "bizops": [
    "Business Operations",
    "Data Analysis",
    "Process Improvement",
    "Systems Management",
    "Analytics",
    "Operations Strategy",
    "Cross-functional Collaboration",
  ],
  "sales": [
    "Sales Strategy",
    "CRM",
    "Lead Generation",
    "Client Relations",
    "Negotiation",
    "Pipeline Management",
    "B2B Sales",
  ],
  "finance": [
    "Financial Analysis",
    "Accounting",
    "Financial Modeling",
    "Budgeting",
    "Reporting",
    "Compliance",
    "Financial Planning",
  ],
  "people-hr": [
    "Talent Acquisition",
    "Recruiting",
    "Candidate Sourcing",
    "Interviewing",
    "HR Systems",
    "Employer Branding",
    "Talent Management",
  ],
  "other": [
    "Administrative Support",
    "Organization",
    "Communication",
    "Time Management",
    "Documentation",
    "Coordination",
    "Remote Work",
  ],
};

/**
 * Category-based related role mappings
 * Maps category to array of canonical role slugs that are related
 */
export const CATEGORY_RELATED_ROLES: Record<RoleCategory, string[]> = {
  "software-engineering": [
    "backend-engineer",
    "frontend-engineer",
    "full-stack-engineer",
    "devops-engineer",
    "cloud-engineer",
    "qa-engineer",
  ],
  "data": [
    "data-engineer",
    "data-analyst",
    "data-scientist",
    "analytics-engineer",
    "business-analyst",
    "business-intelligence-analyst",
  ],
  "ai-ml": [
    "ai-engineer",
    "machine-learning-engineer",
    "data-scientist",
    "data-engineer",
    "software-engineer",
  ],
  "infra": [
    "devops-engineer",
    "cloud-engineer",
    "site-reliability-engineer",
    "security-engineer",
    "software-engineer",
  ],
  "security": [
    "devops-engineer",
    "cloud-engineer",
    "infrastructure-engineer",
    "software-engineer",
  ],
  "product": [
    "product-manager",
    "technical-product-manager",
    "project-manager",
    "program-manager",
    "ux-researcher",
  ],
  "design": [
    "ui-ux-designer",
    "product-designer",
    "ux-researcher",
    "product-manager",
  ],
  "marketing": [
    "digital-marketer",
    "growth-marketer",
    "content-marketer",
    "seo-specialist",
    "social-media-manager",
  ],
  "growth": [
    "growth-marketer",
    "digital-marketer",
    "performance-marketer",
    "data-analyst",
    "product-manager",
  ],
  "customer-success": [
    "customer-success-manager",
    "account-manager",
    "sales-manager",
    "customer-support-specialist",
  ],
  "support": [
    "customer-support-specialist",
    "technical-support-engineer",
    "customer-success-manager",
  ],
  "operations": [
    "operations-manager",
    "program-manager",
    "project-manager",
    "business-development-manager",
  ],
  "bizops": [
    "revenue-operations-manager",
    "sales-operations-manager",
    "operations-manager",
    "business-development-manager",
  ],
  "sales": [
    "sales-manager",
    "account-manager",
    "business-development-manager",
    "partnerships-manager",
    "customer-success-manager",
  ],
  "finance": [
    "financial-analyst",
    "accountant",
    "operations-manager",
  ],
  "people-hr": [
    "technical-recruiter",
    "operations-manager",
  ],
  "other": [
    "virtual-assistant",
    "executive-assistant",
    "customer-support-specialist",
  ],
};

/**
 * Category-based market trend defaults
 */
export const CATEGORY_MARKET_TRENDS: Record<RoleCategory, {
  trendLabel: string;
  activeRolesEstimate: number;
  jobsLast30dEstimate: number;
}> = {
  "software-engineering": { trendLabel: "Growing", activeRolesEstimate: 150, jobsLast30dEstimate: 45 },
  "data": { trendLabel: "Growing", activeRolesEstimate: 80, jobsLast30dEstimate: 25 },
  "ai-ml": { trendLabel: "Trending up", activeRolesEstimate: 60, jobsLast30dEstimate: 20 },
  "infra": { trendLabel: "Stable", activeRolesEstimate: 70, jobsLast30dEstimate: 20 },
  "security": { trendLabel: "Growing", activeRolesEstimate: 50, jobsLast30dEstimate: 15 },
  "product": { trendLabel: "Stable", activeRolesEstimate: 100, jobsLast30dEstimate: 30 },
  "design": { trendLabel: "Stable", activeRolesEstimate: 90, jobsLast30dEstimate: 25 },
  "marketing": { trendLabel: "Stable", activeRolesEstimate: 120, jobsLast30dEstimate: 35 },
  "growth": { trendLabel: "Growing", activeRolesEstimate: 70, jobsLast30dEstimate: 20 },
  "customer-success": { trendLabel: "Stable", activeRolesEstimate: 100, jobsLast30dEstimate: 30 },
  "support": { trendLabel: "Stable", activeRolesEstimate: 150, jobsLast30dEstimate: 40 },
  "operations": { trendLabel: "Stable", activeRolesEstimate: 80, jobsLast30dEstimate: 25 },
  "bizops": { trendLabel: "Growing", activeRolesEstimate: 60, jobsLast30dEstimate: 18 },
  "sales": { trendLabel: "Stable", activeRolesEstimate: 200, jobsLast30dEstimate: 50 },
  "finance": { trendLabel: "Stable", activeRolesEstimate: 70, jobsLast30dEstimate: 20 },
  "people-hr": { trendLabel: "Stable", activeRolesEstimate: 90, jobsLast30dEstimate: 25 },
  "other": { trendLabel: "Stable", activeRolesEstimate: 100, jobsLast30dEstimate: 30 },
};

/**
 * Compute matchScore between a current role and a related role based on canonical metadata
 * Returns a deterministic score (70-85 range) based on family/group similarity
 *
 * Scoring logic:
 * - Same family + same group: 85
 * - Same family + different group: 78
 * - Different family but category-related: 72
 * - Generic fallback: 70
 */
function computeCategoryMatchScore(
  currentSlug: string,
  relatedSlug: string,
  category: RoleCategory,
): number {
  const currentMeta = getCanonicalRoleMetadata(currentSlug);
  const relatedMeta = getCanonicalRoleMetadata(relatedSlug);

  // If either role is not canonical, use lowest score
  if (!currentMeta || !relatedMeta) {
    return 70;
  }

  // Same family, same group → highest match
  if (currentMeta.family === relatedMeta.family && currentMeta.group === relatedMeta.group) {
    return 85;
  }

  // Same family, different group → high match
  if (currentMeta.family === relatedMeta.family) {
    return 78;
  }

  // Different family but in the same category → moderate match
  const categoryRelated = CATEGORY_RELATED_ROLES[category] || [];
  if (categoryRelated.includes(relatedSlug)) {
    return 72;
  }

  // Generic fallback → lowest match
  return 70;
}

/**
 * Get category-based related roles (canonical only)
 * Filters to ensure all returned slugs are in CANONICAL_ROLE_SLUG_SET
 * Falls back to other categories if needed to meet minimum count
 *
 * IMPORTANT: All returned roles MUST have a computed matchScore (never null)
 */
export function getCategoryRelatedRoles(
  category: RoleCategory,
  minCount: number = 3,
  currentSlug?: string,
): Array<{
  slug: string;
  title: string;
  matchScore: number;
}> {
  const relatedSlugs = CATEGORY_RELATED_ROLES[category] || [];

  // Filter to canonical roles only and compute match scores
  let canonicalRelated = relatedSlugs
    .filter(slug => CANONICAL_ROLE_SLUG_SET.has(slug))
    .slice(0, Math.max(minCount, relatedSlugs.length))
    .map(slug => {
      const config = getRoleConfig(slug);
      const matchScore = currentSlug
        ? computeCategoryMatchScore(currentSlug, slug, category)
        : 72; // Default category-related score when no current slug

      return {
        slug,
        title: config?.title ?? slug,
        matchScore,
      };
    });

  // If we don't have enough, add some generic canonical roles as fallback
  if (canonicalRelated.length < minCount) {
    const existingSlugs = new Set(canonicalRelated.map(r => r.slug));

    // Add generic popular roles that aren't already included
    const genericFallbacks = ["software-engineer", "product-manager", "data-engineer", "devops-engineer"];
    for (const slug of genericFallbacks) {
      if (canonicalRelated.length >= minCount) break;
      if (!existingSlugs.has(slug) && CANONICAL_ROLE_SLUG_SET.has(slug)) {
        const config = getRoleConfig(slug);
        if (config) {
          const matchScore = currentSlug
            ? computeCategoryMatchScore(currentSlug, slug, category)
            : 70; // Generic fallback score

          canonicalRelated.push({
            slug,
            title: config.title,
            matchScore,
          });
          existingSlugs.add(slug);
        }
      }
    }
  }

  // Sort by matchScore descending
  canonicalRelated.sort((a, b) => b.matchScore - a.matchScore);

  return canonicalRelated;
}

