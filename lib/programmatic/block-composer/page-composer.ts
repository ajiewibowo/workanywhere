// lib/programmatic/block-composer/page-composer.ts
// SAFE FILE — page composer untuk role atau category fallback

import { loadProgrammaticRoleOrCategory } from "@/lib/programmatic/loader/load-programmatic-role-or-category";
import { renderCategoryPage } from "@/lib/programmatic/block-composer/render-category-page";

/**
 * composeProgrammaticPage
 * -----------------------
 * Composes markdown content for a programmatic page based on slug.
 * 
 * Returns:
 * - Markdown string for category pages
 * - Markdown string for not_found pages
 * - null for role pages (handled by existing pipeline)
 */
export function composeProgrammaticPage(slug: string): string | null {
  // STEP: Role or Category resolver
  const resolved = loadProgrammaticRoleOrCategory(slug);

  if (resolved.type === "category") {
    // Render category fallback page
    return renderCategoryPage(resolved.categorySlug);
  }

  if (resolved.type === "not_found") {
    // Graceful fallback (bukan error)
    return `
# Page Not Found



The page you're looking for does not exist.



Please explore some of our popular remote job categories:



- [Remote Developer Jobs](/remote-jobs/developer)

- [Remote Design Jobs](/remote-jobs/design-creative)

- [Remote Data Analytics Jobs](/remote-jobs/data-analytics)

`.trim();
  }

  // Jika type === "role"
  // Lanjutkan pipeline role seperti biasa
  // Return null untuk menandakan bahwa role handling dilakukan di tempat lain
  return null;
}

