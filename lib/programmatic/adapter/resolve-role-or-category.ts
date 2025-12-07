// lib/programmatic/adapter/resolve-role-or-category.ts
// SAFE FILE — adapter untuk resolve role atau category page

import { loadProgrammaticRoleOrCategory } from "@/lib/programmatic/loader/load-programmatic-role-or-category";
import { renderCategoryPage } from "@/lib/programmatic/block-composer/render-category-page";
import { composeProgrammaticPage } from "@/lib/programmatic/block-composer/page-composer";

export async function resolveRoleOrCategoryPage(slug: string) {
  const res = loadProgrammaticRoleOrCategory(slug);

  // Category fallback
  if (res.type === "category") {
    return {
      found: true,
      html: renderCategoryPage(res.categorySlug),
    };
  }

  // Role page - return null to signal that role should be handled by existing pipeline
  // composeProgrammaticPage returns null for roles (handled elsewhere in page.tsx)
  if (res.type === "role") {
    return {
      found: false,
      html: null,
      isRole: true,
    };
  }

  // Default → return not found fallback HTML
  const notFoundHtml = composeProgrammaticPage(slug);
  return {
    found: false,
    html: notFoundHtml ?? null,
  };
}

