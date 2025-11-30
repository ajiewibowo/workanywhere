/**
 * Canonical URL system for SEO
 * Ensures consistent, clean canonical URLs across the site
 */

import { getSiteUrl } from "@/lib/site";

/**
 * Gets the canonical URL for a given path
 * 
 * Rules:
 * - Strip query params
 * - Strip trailing slash (except root)
 * - Prepend: https://www.workanywhere.pro
 * - Always output absolute URL
 * - No double slashes
 * - No uppercase accidental
 * 
 * @param path - The pathname (e.g., "/jobs/123", "/companies/acme/")
 * @returns A full canonical URL (e.g., "https://www.workanywhere.pro/jobs/123")
 */
export function getCanonical(path: string): string {
  const base = getSiteUrl(); // Already ensures https://www.workanywhere.pro

  // Handle empty or root pathname
  if (!path || path === "/") {
    return base;
  }

  // If pathname is already a full URL, extract pathname
  let pathname = path;
  try {
    const url = new URL(path);
    pathname = url.pathname;
  } catch {
    // Not a URL, treat as pathname
  }

  // Strip query params and hash
  const cleanPath = pathname.split("?")[0].split("#")[0];

  // Normalize: ensure starts with /, remove trailing slash (except root)
  let normalized = cleanPath.startsWith("/") ? cleanPath : `/${cleanPath}`;
  
  // Remove trailing slash except for root
  if (normalized !== "/" && normalized.endsWith("/")) {
    normalized = normalized.slice(0, -1);
  }

  // Ensure lowercase (no accidental uppercase)
  normalized = normalized.toLowerCase();

  // Remove double slashes (except at start)
  normalized = normalized.replace(/([^:]\/)\/+/g, "$1");

  return `${base}${normalized}`;
}

