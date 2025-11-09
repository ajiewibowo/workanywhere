export type PageItem = number | "ellipsis";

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

