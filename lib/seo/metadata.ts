/**
 * Metadata standardizer for consistent SEO metadata across pages
 */

import type { Metadata } from "next";
import { getCanonical } from "./canonical";
import { getOgImage } from "./og-generator";
import { buildMetaDescription } from "../seo";

const DEFAULT_TITLE = "Find remote jobs worldwide | WorkAnywhere.pro";
const DEFAULT_DESCRIPTION =
  "Discover curated remote jobs, companies hiring globally, and work-from-anywhere insights.";

/**
 * Truncates title to max 60 characters
 */
function truncateTitle(title: string, maxLength: number = 60): string {
  if (title.length <= maxLength) return title;
  return title.slice(0, maxLength - 3).trim() + "...";
}

/**
 * Truncates description to max 160 characters
 */
function truncateDescription(description: string, maxLength: number = 160): string {
  if (description.length <= maxLength) return description;
  const trimmed = description.slice(0, maxLength - 3).trim();
  const lastSpace = trimmed.lastIndexOf(" ");
  return lastSpace > 0 ? trimmed.slice(0, lastSpace) + "..." : trimmed + "...";
}

/**
 * Builds standardized metadata for different page types
 * 
 * Page types: job, roleCategory, company, guide, definition
 * 
 * Rules:
 * - Title max 60 chars
 * - Description max 160 chars
 * - Fallback to default title/description
 * - OG image pulled from og-generator
 * - Canonical via getCanonical
 */
export function buildMetadata(
  type: string,
  data: {
    title?: string | null;
    description?: string | null;
    pathname: string;
    publishedTime?: string | null;
    modifiedTime?: string | null;
    companyName?: string | null;
    companyLogo?: string | null;
    role?: string | null;
    [key: string]: any;
  }
): Metadata {
  const { title, description, pathname, publishedTime, modifiedTime, companyName, companyLogo, role, ...rest } = data;

  // Build canonical URL
  const canonical = getCanonical(pathname);

  // Build title with fallback
  const pageTitle = title || DEFAULT_TITLE;
  const finalTitle = truncateTitle(pageTitle);

  // Build description with fallback
  const pageDescription = description
    ? buildMetaDescription(description, DEFAULT_DESCRIPTION)
    : DEFAULT_DESCRIPTION;
  const finalDescription = truncateDescription(pageDescription);

  // Get OG image
  const ogImage = getOgImage(type, {
    title: pageTitle,
    companyName,
    companyLogo,
    role,
    ...rest,
  });

  // Base metadata
  const metadata: Metadata = {
    title: finalTitle,
    description: finalDescription,
    alternates: {
      canonical,
    },
    openGraph: {
      title: finalTitle,
      description: finalDescription,
      url: canonical,
      siteName: "WorkAnywhere.pro",
      type: type === "guide" || type === "definition" ? "article" : "website",
      images: [ogImage],
      ...(publishedTime && { publishedTime }),
      ...(modifiedTime && { modifiedTime }),
    },
    twitter: {
      card: "summary_large_image",
      title: finalTitle,
      description: finalDescription,
      images: [ogImage],
    },
  };

  return metadata;
}

