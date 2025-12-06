export function normalizeRoleSlug(slug: string) {
  if (!slug) return "";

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

  return after;
}
