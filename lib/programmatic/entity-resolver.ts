/**
 * Entity Resolver for Programmatic Engine v1
 * 
 * Resolves entities (currently roles only) from URL slugs.
 * 
 * TODO: Wire real role ontology here (knowledge graph, role taxonomy, etc.)
 */

export type EntityType = "role";

export interface RoleEntity {
  type: "role";
  slug: string; // e.g. "software-engineer"
  name: string; // e.g. "Software Engineer"
  // Optional fields, can be extended later
  // id?: string;
  // canonicalSlug?: string;
}

export type ResolvedEntity = RoleEntity;

/**
 * Converts a slug to a display name
 * e.g. "software-engineer" -> "Software Engineer"
 */
function slugToDisplayName(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Resolves a role entity from a slug
 * 
 * @param params - Object containing roleSlug
 * @returns ResolvedEntity or null if invalid
 */
export function resolveEntityFromSlug(params: { roleSlug: string }): ResolvedEntity | null {
  const { roleSlug } = params;

  // Basic validation: slug should be non-empty and contain only lowercase letters, numbers, and hyphens
  if (!roleSlug || typeof roleSlug !== "string") {
    return null;
  }

  const trimmedSlug = roleSlug.trim().toLowerCase();
  
  // Reject obviously invalid slugs
  if (trimmedSlug.length === 0 || trimmedSlug.length > 100) {
    return null;
  }

  // Basic pattern check: should contain at least one letter
  if (!/[a-z]/.test(trimmedSlug)) {
    return null;
  }

  // Convert slug to display name
  const displayName = slugToDisplayName(trimmedSlug);

  return {
    type: "role",
    slug: trimmedSlug,
    name: displayName,
  };
}

