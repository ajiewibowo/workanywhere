import slugify from "slugify";

/**
 * Generate a consistent company slug from a company name
 *
 * This function standardizes company slug generation across all scrapers
 * to ensure we don't create duplicate companies due to inconsistent slugification.
 *
 * Key behavior:
 * - Treats dots (.) as word separators, so ".io", ".ai", ".so" become "-io", "-ai", "-so"
 * - "Lemon.io" → "lemon-io" (NOT "lemonio")
 * - "Skrapp.io" → "skrapp-io" (NOT "skrappio")
 * - "Nansen.ai" → "nansen-ai" (NOT "nansenai")
 * - "Circle.so" → "circle-so" (NOT "circleso")
 * - "Avalere Health" → "avalere-health" (same as before)
 *
 * This matches the existing data pattern in the database where companies
 * with TLD-like extensions have dashes before the extension.
 *
 * @param name - The company name to slugify
 * @returns A consistent, URL-safe slug for the company
 * @throws Error if name is empty or invalid
 */
export function generateCompanySlug(name: string): string {
  if (!name || typeof name !== "string") {
    throw new Error("generateCompanySlug: name is required and must be a string");
  }

  const trimmedName = name.trim();

  if (trimmedName.length === 0) {
    throw new Error("generateCompanySlug: name cannot be empty after trimming");
  }

  // Normalize the company name:
  // 1. Replace dots with spaces so ".io", ".ai", ".so" become separate words
  // 2. Collapse multiple spaces into single space
  const normalized = trimmedName
    .replace(/\./g, " ")
    .replace(/\s+/g, " ");

  // Use slugify with strict mode for clean, consistent slugs
  return slugify(normalized, {
    lower: true,
    strict: true,
    trim: true,
  });
}
