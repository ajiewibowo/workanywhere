// lib/programmatic/data/programmatic-role-index.ts
// SAFE FILE — index semua role slugs untuk lookup cepat

import { getAllRoles } from "@/lib/programmatic/role-factory/RoleFactory";

/**
 * programmaticRoleIndex
 * ---------------------
 * Array semua role slugs yang valid.
 * Digunakan untuk cek cepat apakah slug adalah roleSlug canonical.
 */
export const programmaticRoleIndex: string[] = getAllRoles().map((role) =>
  role.slug.toLowerCase().trim()
);

