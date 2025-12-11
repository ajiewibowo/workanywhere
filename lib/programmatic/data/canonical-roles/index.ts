// lib/programmatic/data/canonical-roles/index.ts

import { CANONICAL_ROLES, type CanonicalRole } from "./roles";
import {
  ROLE_FAMILIES,
  type RoleFamily,
  type RoleFamilyId,
} from "./families";

export { CANONICAL_ROLES };
export type { CanonicalRole, RoleFamily, RoleFamilyId };

export function getCanonicalRoles(): CanonicalRole[] {
  return CANONICAL_ROLES;
}

export function findCanonicalRole(slug: string): CanonicalRole | null {
  return CANONICAL_ROLES.find((role) => role.slug === slug) ?? null;
}

export function isCanonicalRole(slug: string): boolean {
  return CANONICAL_ROLES.some((role) => role.slug === slug);
}

export function getCanonicalRolesByFamily(
  familyId: RoleFamilyId,
): CanonicalRole[] {
  return CANONICAL_ROLES.filter((role) => role.family === familyId);
}

export function getRoleFamilies(): RoleFamily[] {
  return ROLE_FAMILIES;
}
