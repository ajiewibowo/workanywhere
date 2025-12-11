// lib/programmatic/role/canonicalRoleRegistry.ts

import {
  getCanonicalRoles,
  findCanonicalRole,
  isCanonicalRole,
} from "../data/canonical-roles";
import type {
  CanonicalRole,
  RoleFamilyId,
} from "../data/canonical-roles";

/**
 * Normalisasi slug ringan:
 * - lower-case
 * - trim
 * - spasi → dash
 */
function normalizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "-");
}

/**
 * Mengembalikan slug canonical jika ada,
 * atau null jika slug ini bukan canonical.
 */
export function resolveCanonicalRoleSlug(rawSlug: string): string | null {
  const normalized = normalizeSlug(rawSlug);
  const role = findCanonicalRole(normalized);
  return role ? role.slug : null;
}

/**
 * Ambil metadata canonical role (family, group, label)
 * berdasarkan slug apa pun (raw / normalized).
 */
export function getCanonicalRoleMetadata(
  rawSlug: string,
): CanonicalRole | null {
  const normalized = normalizeSlug(rawSlug);
  return findCanonicalRole(normalized);
}

/**
 * Shortcut boolean: apakah slug ini canonical?
 */
export function isCanonicalRoleSlug(rawSlug: string): boolean {
  const normalized = normalizeSlug(rawSlug);
  return isCanonicalRole(normalized);
}

/**
 * Annotate sebuah object yang punya slug dengan informasi canonical.
 * Tidak mengubah input, hanya mengembalikan copy yang sudah diperkaya.
 */
export function annotateWithCanonicalRole<T extends { slug: string }>(
  input: T,
): T & {
  canonicalSlug: string | null;
  canonicalFamily: RoleFamilyId | null;
  canonicalGroup: string | null;
  isCanonical: boolean;
} {
  const meta = getCanonicalRoleMetadata(input.slug);

  if (!meta) {
    return {
      ...input,
      canonicalSlug: null,
      canonicalFamily: null,
      canonicalGroup: null,
      isCanonical: false,
    };
  }

  return {
    ...input,
    canonicalSlug: meta.slug,
    canonicalFamily: meta.family,
    canonicalGroup: meta.group,
    isCanonical: true,
  };
}

/**
 * Helper: ambil semua canonical role untuk 1 family.
 * Bisa dipakai nanti untuk sitemap / UI filter / dsb.
 */
export function listCanonicalRolesByFamily(familyId: RoleFamilyId): CanonicalRole[] {
  const roles = getCanonicalRoles();
  return roles.filter((role) => role.family === familyId);
}
