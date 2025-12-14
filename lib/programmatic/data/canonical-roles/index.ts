// lib/programmatic/data/canonical-roles/index.ts

import { CANONICAL_ROLES, type CanonicalRole } from "./roles";
import {
  STAGED_CANONICAL_ROLES,
  getAllStagedRoles,
  getEnabledStagedRoles,
  isStagedRoleEnabled,
} from "./staged-roles";
import {
  ROLE_FAMILIES,
  type RoleFamily,
  type RoleFamilyId,
} from "./families";

export { CANONICAL_ROLES, STAGED_CANONICAL_ROLES };
export type { CanonicalRole, RoleFamily, RoleFamilyId };

/**
 * Get all canonical roles (existing + staged, enabled + disabled)
 */
export function getAllCanonicalRoles(): CanonicalRole[] {
  // Existing roles default to enabled: true (backward compatible)
  const existingRoles = CANONICAL_ROLES.map((role) => ({
    ...role,
    enabled: role.enabled !== false, // Default true if not explicitly false
  }));
  return [...existingRoles, ...getAllStagedRoles()];
}

export function getCanonicalRoles() {
  return getAllCanonicalRoles();
}

/**
 * Get only enabled canonical roles (for routing, sitemap, etc.)
 * This is the main function used by routing guard
 */
export function getEnabledCanonicalRoles(): CanonicalRole[] {
  // Existing roles are enabled by default
  const existingEnabled = CANONICAL_ROLES.filter(
    (role) => role.enabled !== false
  );
  const stagedEnabled = getEnabledStagedRoles();
  return [...existingEnabled, ...stagedEnabled];
}

/**
 * Find canonical role by slug (checks both existing and staged)
 */
export function findCanonicalRole(slug: string): CanonicalRole | null {
  // Check existing roles first
  const existing = CANONICAL_ROLES.find((role) => role.slug === slug);
  if (existing) {
    return {
      ...existing,
      enabled: existing.enabled !== false,
    };
  }
  // Check staged roles
  return getAllStagedRoles().find((role) => role.slug === slug) ?? null;
}

/**
 * Check if a role is canonical (enabled or disabled)
 */
export function isCanonicalRole(slug: string): boolean {
  return (
    CANONICAL_ROLES.some((role) => role.slug === slug) ||
    getAllStagedRoles().some((role) => role.slug === slug)
  );
}

/**
 * Check if a canonical role is enabled (for routing guard)
 */
export function isCanonicalRoleEnabled(slug: string): boolean {
  // Check existing roles (default enabled)
  const existing = CANONICAL_ROLES.find((role) => role.slug === slug);
  if (existing) {
    return existing.enabled !== false;
  }
  // Check staged roles
  return isStagedRoleEnabled(slug);
}

/**
 * Get canonical roles by family (only enabled)
 */
export function getCanonicalRolesByFamily(
  familyId: RoleFamilyId,
): CanonicalRole[] {
  return getEnabledCanonicalRoles().filter((role) => role.family === familyId);
}

export function getRoleFamilies(): RoleFamily[] {
  return ROLE_FAMILIES;
}

/**
 * Get Set of enabled canonical role slugs (for routing guard)
 * This is the unified function that includes both existing and staged roles
 */
export function getEnabledCanonicalRoleSlugSet(): Set<string> {
  const enabledRoles = getEnabledCanonicalRoles();
  return new Set(enabledRoles.map((r) => r.slug));
}
