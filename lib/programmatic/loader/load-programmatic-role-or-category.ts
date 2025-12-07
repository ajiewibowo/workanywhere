// lib/programmatic/loader/load-programmatic-role-or-category.ts
// SAFE FILE — loader wrapper untuk role atau kategori fallback.

import { resolveCategoryFallback } from "@/lib/programmatic/slug-resolver/fallback-category-resolver";
import { programmaticRoleIndex } from "@/lib/programmatic/data/programmatic-role-index";

/**
 * loadProgrammaticRoleOrCategory
 * ------------------------------
 * Mengembalikan:
 *  - { type: "role", roleSlug }
 *  - { type: "category", categorySlug }
 *  - { type: "not_found" }
 */
export function loadProgrammaticRoleOrCategory(slug: string) {
  if (!slug) {
    return { type: "not_found" as const };
  }

  const normalized = slug.toLowerCase().trim();

  // 1) Cek apakah slug adalah roleSlug canonical
  const isRole = programmaticRoleIndex.includes(normalized);

  if (isRole) {
    return {
      type: "role" as const,
      roleSlug: normalized,
    };
  }

  // 2) Jika bukan roleSlug → cek fallback resolver kategori
  const categorySlug = resolveCategoryFallback(normalized);

  if (categorySlug) {
    return {
      type: "category" as const,
      categorySlug,
    };
  }

  // 3) Jika bukan role dan bukan kategori → not found (handled gracefully by composer)
  return {
    type: "not_found" as const,
  };
}

