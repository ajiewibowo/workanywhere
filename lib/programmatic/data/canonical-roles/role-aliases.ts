/**
 * ROLE ALIASES
 *
 * Maps non-canonical role slugs to their canonical slug.
 * Canonical slugs MUST live in canonical-roles/roles.ts or canonical-roles/staged-roles.ts
 *
 * SEO RULE:
 * - Alias → 301 redirect → Canonical
 * - Alias NEVER renders UI
 */
export const ROLE_ALIASES: Record<string, string> = {
  "site-reliability-engineer": "sre-engineer",
  // add more aliases here if needed
};
