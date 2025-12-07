// lib/programmatic/slug-resolver/fallback-category-resolver.ts
// SAFE FILE — fallback resolver untuk slug kategori yang belum punya halaman role.

// import alias map
import { categoryAliasMap } from "@/lib/programmatic/data/category-alias-map";

/**
 * resolveCategoryFallback
 * -----------------------
 * Jika slug bukan roleSlug valid, cek apakah slug itu adalah alias kategori.
 * Jika ya → return canonical category slug
 * Jika tidak → return null
 */
export function resolveCategoryFallback(slug: string): string | null {
  if (!slug) return null;

  const normalized = slug.toLowerCase().trim();

  if (categoryAliasMap[normalized]) {
    return categoryAliasMap[normalized];
  }

  return null;
}

