/**
 * JSON-LD structured data generators for SEO
 */

import { getSiteUrl } from "@/lib/site";
import { getCanonical } from "./canonical";

const siteUrl = getSiteUrl();

/**
 * Generates JobPosting JSON-LD schema
 * 
 * Rules:
 * - Telecommute job location type
 * - Full schema.org compliance
 * - Handle missing/null fields gracefully
 */
export function jobPostingJsonLd(job: {
  id: string;
  title: string;
  slug: string;
  description?: string | null;
  job_summary?: string | null;
  posted_at?: string | null;
  created_at?: string | null;
  expires_at?: string | null;
  employment_type?: string | null;
  location?: string | null;
  company?: string | null;
  company_slug?: string | null;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_currency?: string | null;
  salary_period?: string | null;
  [key: string]: any;
}): Record<string, unknown> | null {
  if (!job?.title || !job?.slug || !job?.id) {
    return null;
  }

  const url = getCanonical(`/jobs/${job.slug}`);

  // Extract description
  const description = job.job_summary || job.description || job.title;
  const descriptionText = typeof description === "string" 
    ? description.slice(0, 5000).trim() 
    : job.title;

  // Format dates
  const datePosted = job.posted_at || job.created_at;
  const validThrough = job.expires_at;

  // Build hiring organization
  const hiringOrganization = job.company
    ? {
        "@type": "Organization",
        name: job.company,
        ...(job.company_slug && {
          url: getCanonical(`/companies/${job.company_slug}`),
        }),
      }
    : undefined;

  // Build job location (always telecommute)
  const jobLocation = {
    "@type": "Place",
    address: {
      "@type": "PostalAddress",
      addressLocality: job.location || "Remote",
    },
  };

  // Build salary if available
  const estimatedSalary =
    job.salary_currency && (job.salary_min || job.salary_max)
      ? {
          "@type": "MonetaryAmount",
          currency: job.salary_currency,
          value: {
            "@type": "QuantitativeValue",
            ...(job.salary_min && { minValue: job.salary_min }),
            ...(job.salary_max && { maxValue: job.salary_max }),
            unitText:
              job.salary_period?.toLowerCase().includes("year") ||
              job.salary_period?.toLowerCase().includes("annual")
                ? "YEAR"
                : job.salary_period?.toLowerCase().includes("month")
                ? "MONTH"
                : job.salary_period?.toLowerCase().includes("week")
                ? "WEEK"
                : job.salary_period?.toLowerCase().includes("hour")
                ? "HOUR"
                : "YEAR",
          },
        }
      : undefined;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: descriptionText,
    ...(datePosted && { datePosted }),
    ...(validThrough && { validThrough }),
    ...(job.employment_type && { employmentType: job.employment_type }),
    jobLocationType: "TELECOMMUTE",
    jobLocation,
    ...(hiringOrganization && { hiringOrganization }),
    identifier: {
      "@type": "PropertyValue",
      name: job.company || "WorkAnywhere.pro",
      value: job.id,
    },
    url,
  };

  if (estimatedSalary) {
    schema.estimatedSalary = estimatedSalary;
  }

  return schema;
}

/**
 * Generates ItemList JSON-LD schema
 * 
 * Rules:
 * - Canonical URLs only
 * - Handle missing/null fields gracefully
 */
export function itemListJsonLd(items: string[]): Record<string, unknown> | null {
  if (!items || items.length === 0) {
    return null;
  }

  // Ensure all items are canonical URLs
  const canonicalItems = items.map((item) => {
    // If it's already a full URL, use getCanonical to normalize
    if (item.startsWith("http")) {
      try {
        const url = new URL(item);
        return getCanonical(url.pathname);
      } catch {
        return getCanonical(item);
      }
    }
    return getCanonical(item);
  });

  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: canonicalItems.map((url, index) => ({
      "@type": "ListItem",
      position: index + 1,
      url,
    })),
  };
}

/**
 * Generates Article JSON-LD schema for guides/definitions
 * 
 * Rules:
 * - Full schema.org compliance
 * - Handle missing/null fields gracefully
 */
export function articleJsonLd(article: {
  title: string;
  slug: string;
  description?: string | null;
  publishedTime?: string | null;
  modifiedTime?: string | null;
  author?: string | null;
  [key: string]: any;
}): Record<string, unknown> | null {
  if (!article?.title || !article?.slug) {
    return null;
  }

  const url = getCanonical(`/${article.type || "guides"}/${article.slug}`);

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: article.title,
    ...(article.description && { description: article.description }),
    url,
    ...(article.publishedTime && { datePublished: article.publishedTime }),
    ...(article.modifiedTime && { dateModified: article.modifiedTime }),
    publisher: {
      "@type": "Organization",
      name: "WorkAnywhere.pro",
      url: siteUrl,
    },
    ...(article.author && {
      author: {
        "@type": "Person",
        name: article.author,
      },
    }),
  };

  return schema;
}

