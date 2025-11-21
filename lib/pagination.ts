export type PageItem = number | "ellipsis";

// Default page size for category pages (remote-jobs and job categories)
// Smaller in development for easy testing, normal in production
export const DEFAULT_CATEGORY_PAGE_SIZE =
  process.env.NODE_ENV === "development" ? 3 : 20;

/**
 * Calculate the from/to range for Supabase pagination
 * @param page - Current page number (1-based)
 * @param pageSize - Number of items per page
 * @returns Object with from and to indices for Supabase .range()
 */
export function getRangeForPage(
  page: number,
  pageSize: number = DEFAULT_CATEGORY_PAGE_SIZE
): { from: number; to: number } {
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;
  return { from, to };
}

/**
 * Build pagination items with ellipsis for UI display
 * @param current - Current page number
 * @param total - Total number of pages
 * @param delta - Number of pages to show before/after current page
 * @returns Array of page numbers and ellipsis markers
 */
export function buildPagination(current: number, total: number, delta = 2): PageItem[] {
  if (total <= 1) return [1];

  const pages: PageItem[] = [];

  // Always show first page
  pages.push(1);

  const left = Math.max(2, current - delta);
  const right = Math.min(total - 1, current + delta);

  // Add ellipsis if there's a gap between page 1 and the left range
  if (left > 2) {
    pages.push("ellipsis");
  }

  // Add pages in the range around current page
  for (let p = left; p <= right; p++) {
    pages.push(p);
  }

  // Add ellipsis if there's a gap between the right range and last page
  if (right < total - 1) {
    pages.push("ellipsis");
  }

  // Always show last page (if it's not already included)
  if (total > 1) {
    pages.push(total);
  }

  return pages;
}

