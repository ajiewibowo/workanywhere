// lib/programmatic/related/types.ts

export type RoleFamily =
  | "engineering"
  | "product"
  | "design"
  | "data"
  | "customer"
  | "marketing"
  | "other";

export type SeniorityLevel = "entry" | "mid" | "senior" | "mixed";

export type RoleMeta = {
  slug: string;
  label: string;
  family: RoleFamily;
  seniority: SeniorityLevel;
  skills: string[]; // high-level skill tags
};

export type RelatedRole = {
  slug: string;
  label: string;
  score: number;
};

/**
 * Simple helper: derive family from slug/title if needed.
 * Bisa dipakai di masa depan kalau mau auto-map.
 */
export function inferFamilyFromSlug(slug: string): RoleFamily {
  const s = slug.toLowerCase();

  if (s.includes("engineer") || s.includes("developer")) return "engineering";
  if (s.includes("product-manager") || s.includes("product-")) return "product";
  if (s.includes("designer") || s.includes("ux") || s.includes("ui")) return "design";
  if (s.includes("data-") || s.includes("analyst") || s.includes("scientist")) return "data";
  if (s.includes("support") || s.includes("success")) return "customer";
  if (s.includes("marketing") || s.includes("growth")) return "marketing";

  return "other";
}
