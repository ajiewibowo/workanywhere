// lib/programmatic/role-factory/RoleFactory.ts

/**
 * RoleFactory v1
 *
 * Engine utama untuk:
 * - resolve role dari slug
 * - menyediakan SEO defaults
 * - validasi seluruh role configs
 * - menjadi adapter antara RoleTemplate dan roles.config.ts
 *
 * File ini TIDAK melakukan:
 * - semantic generation
 * - embeddings
 * - knowledge graph logic
 *
 * Semua itu akan muncul di task Phase 6 berikutnya.
 */

import {
  ProgrammaticRoleConfig,
  RoleValidationResult,
  validateRoleConfig,
  createRoleConfig,
} from "@/lib/programmatic/role-factory/ProgrammaticRoleConfig";

import { ROLES } from "@/lib/programmatic/data/roles.config";

/**
 * Convert array ↦ map for O(1) lookup.
 */
const ROLE_MAP: Record<string, ProgrammaticRoleConfig> = {};

for (const role of ROLES) {
  ROLE_MAP[role.slug] = role;
}

/**
 * Mengembalikan list seluruh roles.
 */
export function getAllRoles(): ProgrammaticRoleConfig[] {
  return ROLES;
}

/**
 * Ambil role config berdasarkan slug.
 * Jika tidak ditemukan → return null (jangan lempar error).
 *
 * RoleTemplate / routing bisa memutuskan tindakan selanjutnya.
 */
export function getRoleConfig(
  slug: string,
): ProgrammaticRoleConfig | null {
  if (!slug) return null;

  const normalized = slug.toLowerCase().trim();
  return ROLE_MAP[normalized] ?? null;
}

/**
 * Cek apakah slug valid & tersedia.
 */
export function hasRole(slug: string): boolean {
  if (!slug) return false;
  return ROLE_MAP[slug.toLowerCase()] !== undefined;
}

/**
 * Generate SEO defaults berdasarkan role config.
 * Role yang tidak punya SEO title atau canonical akan diisi otomatis.
 */
export function resolveSeoForRole(
  role: ProgrammaticRoleConfig,
): {
  title: string;
  description: string;
  canonical: string;
} {
  const seoTitle =
    role.seoTitle && role.seoTitle.length > 0
      ? role.seoTitle
      : `${role.title} Remote Jobs`;

  const description =
    role.seoDescription && role.seoDescription.length > 0
      ? role.seoDescription
      : `Explore remote ${role.title} opportunities from global companies.`;

  const canonical =
    role.canonicalUrl && role.canonicalUrl.length > 0
      ? role.canonicalUrl
      : `/remote-jobs/${role.slug}`;

  return {
    title: seoTitle,
    description,
    canonical,
  };
}

/**
 * Validasi 1 role config + inject fallback SEO values.
 */
export function validateAndNormalizeRole(
  role: ProgrammaticRoleConfig,
): RoleValidationResult {
  return validateRoleConfig(role);
}

/**
 * Validate seluruh role config.
 *
 * Tidak melempar error, tapi mengembalikan hasil validasi lengkap.
 *
 * Dipakai untuk:
 * - QA internal
 * - CLI sandbox
 * - Build health check (opsional)
 */
export function validateAllRoles(): {
  ok: boolean;
  results: Record<string, RoleValidationResult>;
} {
  const results: Record<string, RoleValidationResult> = {};
  let allOk = true;

  for (const role of ROLES) {
    const result = validateRoleConfig(role);
    results[role.slug] = result;

    if (!result.ok) {
      allOk = false;
    }
  }

  return {
    ok: allOk,
    results,
  };
}

/**
 * Utility: Ambil role taxonomy (kategori).
 * Bisa dipakai untuk navigation, clustering, dsb.
 */
export function getRolesByCategory(
  category: ProgrammaticRoleConfig["category"],
): ProgrammaticRoleConfig[] {
  return ROLES.filter((r) => r.category === category);
}

/**
 * Utility: Ambil hanya roles yang boleh masuk sitemap.
 * experimental / hidden = excluded.
 */
export function getSitemapEligibleRoles(): ProgrammaticRoleConfig[] {
  return ROLES.filter((r) => {
    if (r.flags?.hidden) return false;
    if (r.flags?.experimental) return false;
    return true;
  });
}

/**
 * Debug helper (opsional).
 * Jangan gunakan di production path.
 */
export function debugRoleConfig(slug: string) {
  const role = getRoleConfig(slug);
  if (!role) return console.log(`[RoleFactory] Not found: ${slug}`);

  const seo = resolveSeoForRole(role);
  console.log(`\n[RoleFactory Debug] ${role.slug}`);
  console.log("title:", role.title);
  console.log("seo:", seo);
  console.log("category:", role.category);
  console.log("filters:", role.defaultFilters);
  console.log("flags:", role.flags);
}
