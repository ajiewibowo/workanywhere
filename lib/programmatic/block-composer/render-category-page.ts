// lib/programmatic/block-composer/render-category-page.ts
// SAFE FILE — renderer sederhana untuk halaman kategori fallback.

import { capitalizeWords } from "@/lib/programmatic/utils/capitalize-words";

/**
 * renderCategoryPage
 * ------------------
 * Menghasilkan markdown untuk halaman kategori seperti:
 * - developer
 * - design-creative
 * - data-analytics
 *
 * Versi ini sudah pakai branding "WorkAnywhere.pro" (bukan WA.PRO).
 */
export function renderCategoryPage(categorySlug: string): string {
  const title = categorySlug
    ? capitalizeWords(categorySlug.replace(/-/g, " "))
    : "Remote Jobs";

  const cleanTitle = title.toLowerCase();

  return `
Remote ${title} Jobs
Explore curated remote ${cleanTitle} opportunities from global companies hiring today.

This page is generated automatically as part of WorkAnywhere.pro's category system.
You are seeing this because the URL refers to a category, not a specific role.

Popular Roles in ${title}
Coming soon (Phase 25 integration)
This section will list all relevant role pages under this category.

Browse All Remote Jobs
Visit [Remote Jobs Index](/remote-jobs) to explore more opportunities.
  `.trim();
}
