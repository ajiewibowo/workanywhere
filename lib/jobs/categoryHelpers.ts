// lib/jobs/categoryHelpers.ts

export function humanizeCategorySlug(slug: string): string {
  return slug
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function buildCategoryTitle(slug: string): string {
  const human = humanizeCategorySlug(slug);
  // Bisa dibuat lebih pintar per kategori kalau mau (e.g. Senior vs Entry Level)
  return `Remote ${human} Jobs`;
}

