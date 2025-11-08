/**
 * SEO utility functions for generating metadata.
 */

/**
 * Builds a meta description from raw text, ensuring it doesn't exceed 155 characters
 * and doesn't cut words in the middle.
 *
 * @param raw - The raw text to process (can be null or undefined)
 * @param fallback - The fallback text to use if raw is empty
 * @returns A properly truncated description with ellipsis if needed
 */
export function buildMetaDescription(
  raw: string | null | undefined,
  fallback: string
): string {
  const base = (raw || fallback).replace(/\s+/g, " ").trim();

  if (base.length <= 155) return base;

  const sliced = base.slice(0, 155);
  const lastSpace = sliced.lastIndexOf(" ");

  // If we found a space, cut at that space; otherwise use the slice as-is
  const trimmed = lastSpace > 0 ? sliced.slice(0, lastSpace) : sliced;

  return trimmed.trimEnd() + "…";
}

