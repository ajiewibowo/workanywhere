import { ProgrammaticRoleSlug } from "../types";

export function normalizeRoleSlug(slug: string): ProgrammaticRoleSlug {
  if (!slug) return "" as ProgrammaticRoleSlug;

  const before = slug;

  const after = before
    .trim()
    .toLowerCase()
    .replace(/_/g, "-")
    .replace(/\s+/g, "-");

  // Optional debug log – jangan spam
  if (process.env.NODE_ENV === "development" && before !== after) {
    // eslint-disable-next-line no-console
    console.debug("[RoleSlugNorm]", { before, after });
  }

  return after as ProgrammaticRoleSlug;
}

/**
 * Slug Normalizer v2
 * - Membersihkan noise ATS (salary, location, (m/f/d), punctuation)
 * - ASCII only
 * - Collapse separators
 * - Idempotent
 */
export function normalizeRoleSlugV2(input: string): string {
  if (!input) return "";

  let s = input.toLowerCase().trim();

  // 1) Remove content in parentheses → (senior), (m/f/d), (contract), (india) etc
  s = s.replace(/\([^)]*\)/g, " ");

  // 2) Remove salary expressions: $215k, $120,000, 100k, 200k-ote
  s = s.replace(/\$?\d+[kK]?(-\d+[kK]?)?/g, " ");

  // 3) Remove common ATS noise: [template], [internal], [job], etc
  s = s.replace(/\[[^\]]*\]/g, " ");

  // 4) Remove punctuation: , + | & :
  s = s.replace(/[,+|&:]/g, " ");

  // 5) Convert all non-word characters to dash
  s = s.replace(/[^a-z0-9]+/g, "-");

  // 6) Collapse multiple dashes
  s = s.replace(/-+/g, "-");

  // 7) Trim leading/trailing dashes
  s = s.replace(/^-+|-+$/g, "");

  return s;
}
