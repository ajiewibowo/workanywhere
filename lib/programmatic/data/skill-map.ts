/**
 * Skill Mapping & Path Resolver
 *
 * Centralized skill → URL resolver untuk semua sistem.
 * Semua skill links harus pakai helper ini untuk konsistensi.
 */

/**
 * Skill slug mapping
 * Maps skill identifiers to their canonical search slugs
 */
export const SKILL_MAP = {
  // Tech skills
  communication: "communication",
  python: "python",
  aws: "aws",
  sql: "sql",
  kubernetes: "kubernetes",
  typescript: "typescript",
  react: "react",
  "problem-solving": "problem-solving",
  postgresql: "postgresql",
  javascript: "javascript",
  go: "go",
  figma: "figma",
  git: "git",
  seo: "seo",
  ruby: "ruby",
  php: "php",
  nodejs: "nodejs",
  "node-js": "nodejs",
  "node.js": "nodejs",
  nextjs: "nextjs",
  "next-js": "nextjs",
  "next.js": "nextjs",

  // Non-tech skills
  "project-management": "project-management",
  "data-analysis": "data-analysis",
} as const;

/**
 * Get canonical path for a skill
 * Returns /remote-jobs/{slug} for canonical skill pages
 *
 * @param skill - Skill identifier (e.g., "python", "react", "node-js")
 * @returns Canonical skill page URL (e.g., "/remote-jobs/python")
 */
export function getSkillPath(skill: string): string {
  const normalized = skill.toLowerCase().trim();
  const mappedSkill = SKILL_MAP[normalized as keyof typeof SKILL_MAP] || normalized;
  return `/remote-jobs/${mappedSkill}`;
}

/**
 * Check if a skill slug is in the mapping
 * @param skill - Skill identifier to check
 * @returns true if skill is in mapping
 */
export function isKnownSkill(skill: string): boolean {
  const normalized = skill.toLowerCase().trim();
  return normalized in SKILL_MAP;
}

/**
 * Get all known skill slugs
 * @returns Array of all skill slug keys
 */
export function getAllSkillSlugs(): string[] {
  return Object.keys(SKILL_MAP);
}
