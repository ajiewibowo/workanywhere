/**
 * SEO utility functions for generating metadata.
 */

import { stripHtml } from "@/lib/html";
import { getSiteUrl } from "@/lib/site";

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

/**
 * Maps employment type strings to Schema.org JobPosting employmentType values.
 * Schema.org expects: FULL_TIME, PART_TIME, CONTRACTOR, TEMPORARY, INTERN, VOLUNTEER, PER_DIEM, OTHER
 */
function mapEmploymentTypeToSchemaOrg(
  employmentType: string | null | undefined
): string | undefined {
  if (!employmentType) return undefined;

  const normalized = employmentType.toLowerCase().trim();

  // Map common variations to Schema.org values
  if (normalized.includes("full") || normalized.includes("full-time")) {
    return "FULL_TIME";
  }
  if (normalized.includes("part") || normalized.includes("part-time")) {
    return "PART_TIME";
  }
  if (normalized.includes("contract")) {
    return "CONTRACTOR";
  }
  if (normalized.includes("temporary") || normalized.includes("temp")) {
    return "TEMPORARY";
  }
  if (normalized.includes("intern")) {
    return "INTERN";
  }
  if (normalized.includes("volunteer")) {
    return "VOLUNTEER";
  }
  if (normalized.includes("per-diem") || normalized.includes("per diem")) {
    return "PER_DIEM";
  }

  // Default fallback
  return "FULL_TIME";
}

/**
 * Formats a date string to YYYY-MM-DD format for Schema.org.
 * Handles ISO datetime strings and extracts just the date portion.
 */
function formatDateForSchema(dateString: string | null | undefined): string | undefined {
  if (!dateString) return undefined;

  // If it's already in YYYY-MM-DD format, return as-is
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return dateString;
  }

  // Extract date portion from ISO datetime string
  const datePart = dateString.split("T")[0];
  if (/^\d{4}-\d{2}-\d{2}$/.test(datePart)) {
    return datePart;
  }

  return undefined;
}

/**
 * Computes validThrough date as datePosted + 30 days.
 */
function computeValidThrough(datePosted: string | undefined): string | undefined {
  if (!datePosted) return undefined;

  try {
    const d = new Date(datePosted);
    if (isNaN(d.getTime())) return undefined;

    d.setDate(d.getDate() + 30);
    return d.toISOString().split("T")[0];
  } catch {
    return undefined;
  }
}

/**
 * Generates JobPosting JSON-LD structured data for a job.
 *
 * @param job - Job object with fields: title, slug, company, description_html, description, job_summary, posted_at, created_at, source_posted_at, employment_type
 * @param company - Company object with fields: name, website_url, logo_url, domain (can be null, will fallback to job.company)
 * @returns JobPosting JSON-LD object or null if required fields are missing
 */
export function generateJobPostingJsonLd(
  job: {
    title: string;
    slug: string;
    company?: string | null;
    description_html?: string | null;
    description?: string | null;
    job_summary?: string | null;
    posted_at?: string | null;
    created_at?: string | null;
    source_posted_at?: string | null;
    employment_type?: string | null;
  },
  company: {
    name: string;
    website_url?: string | null;
    logo_url?: string | null;
    domain?: string | null;
  } | null
): Record<string, unknown> | null {
  // Required fields check
  if (!job?.title || !job?.slug) {
    return null;
  }

  // Extract plain text description
  // Priority: job_summary (already plain text) > description_html (strip HTML) > description (may be HTML)
  let plainDescription = "";
  if (job.job_summary) {
    plainDescription = job.job_summary.trim();
  } else if (job.description_html) {
    plainDescription = stripHtml(job.description_html).trim();
  } else if (job.description) {
    // description might be HTML, so strip it
    plainDescription = stripHtml(job.description).trim();
  }

  // Determine datePosted: source_posted_at > posted_at > created_at
  const datePosted =
    formatDateForSchema(job.source_posted_at) ||
    formatDateForSchema(job.posted_at) ||
    formatDateForSchema(job.created_at);

  // Compute validThrough (datePosted + 30 days)
  const validThrough = computeValidThrough(datePosted);

  // Map employment type
  const employmentType = mapEmploymentTypeToSchemaOrg(job.employment_type);

  // Build base URL and job URL
  const baseUrl = getSiteUrl();
  const url = `${baseUrl}/jobs/${job.slug}`;

  // Build hiring organization
  // Priority: company.name > job.company > "Unknown company"
  const companyName = company?.name || job.company || "Unknown company";
  const hiringOrganization: Record<string, unknown> = {
    "@type": "Organization",
    name: companyName,
  };

  // Add optional company fields
  if (company?.website_url) {
    hiringOrganization.sameAs = company.website_url;
  } else if (company?.domain) {
    hiringOrganization.sameAs = `https://${company.domain}`;
  }

  if (company?.logo_url) {
    hiringOrganization.logo = company.logo_url;
  }

  // Build the JSON-LD object
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org/",
    "@type": "JobPosting",
    title: job.title,
    description: plainDescription || job.title,
    ...(datePosted && { datePosted }),
    ...(validThrough && { validThrough }),
    employmentType: employmentType || "FULL_TIME",
    jobLocationType: "TELECOMMUTE",
    hiringOrganization,
    identifier: {
      "@type": "PropertyValue",
      name: "WorkAnywhere.pro",
      value: job.slug,
    },
    url,
    directApply: true,
  };

  return jsonLd;
}

