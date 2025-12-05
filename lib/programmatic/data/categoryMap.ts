// lib/programmatic/data/categoryMap.ts

// Optional: bisa lo refine nanti kalau mau pakai union type kuat
export type CategoryParentSlug =
  | "general-remote-work"
  | "operations"
  | "customer-service"
  | "management"
  | "software-development"
  | "marketing"
  | "sales"
  | "design";

export const CATEGORY_PARENT: Record<string, CategoryParentSlug> = {
  // General remote / entry level
  "entry-level-remote-jobs": "general-remote-work",
  "no-experience-remote-jobs": "general-remote-work",

  // Ops / admin
  "remote-virtual-assistant": "operations",
  "remote-administrative-assistant": "operations",
  "remote-data-entry": "operations",

  // Customer service / support
  "remote-customer-support": "customer-service",

  // Management
  "remote-project-manager": "management",
  "remote-product-manager": "management",

  // Software / engineering
  "remote-frontend-developer": "software-development",
  "remote-backend-developer": "software-development",
  "remote-fullstack-developer": "software-development",
  "remote-software-engineer": "software-development",
  "remote-python-developer": "software-development",
  "remote-react-developer": "software-development",

  // Marketing / content / growth
  "remote-marketing-jobs": "marketing",
  "remote-content-writer": "marketing",
  "remote-social-media-manager": "marketing",

  // Sales
  "remote-sales-jobs": "sales",

  // Design
  "remote-ux-ui-designer": "design",
  "remote-product-designer": "design"
};

export function getParentCategory(slug: string): CategoryParentSlug | null {
  return CATEGORY_PARENT[slug] ?? null;
}

// Optional helper: bisa kepakai buat internal linking / hubs
export function getKeywordsForCategory(category: CategoryParentSlug): string[] {
  return Object.entries(CATEGORY_PARENT)
    .filter(([, parent]) => parent === category)
    .map(([keywordSlug]) => keywordSlug);
}
