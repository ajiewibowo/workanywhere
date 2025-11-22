/**
 * SEO utility functions for generating metadata.
 */

import { stripHtml } from "@/lib/html";
import { getSiteUrl } from "@/lib/site";
import { getCompanyLogoUrl } from "@/lib/company-utils";

/**
 * Builds a canonical URL from a pathname, ensuring it uses the correct base URL.
 * Always uses https://www.workanywhere.pro as the base (via getSiteUrl()).
 *
 * @param pathname - The pathname (e.g., "/", "/jobs/123", "/companies/acme")
 * @returns A full canonical URL (e.g., "https://www.workanywhere.pro/jobs/123")
 */
export function buildCanonical(pathname: string): string {
  const base = getSiteUrl(); // Already ensures https://www.workanywhere.pro

  // Handle empty or root pathname
  if (!pathname || pathname === "/") {
    return base;
  }

  // If pathname is already a full URL, return as-is (shouldn't happen, but handle gracefully)
  if (pathname.startsWith("http://") || pathname.startsWith("https://")) {
    return pathname;
  }

  // Ensure pathname starts with leading slash
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;

  return `${base}${normalized}`;
}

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
 * Used as fallback when expires_at is not available.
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
 * Infers applicantLocationRequirements from job location data.
 * Always returns a Country object, defaulting to Worldwide if location cannot be reliably inferred.
 */
function inferApplicantLocationRequirements(job: any): any {
  // Get location from various possible fields
  const rawLocation =
    job.region ||
    job.location ||
    job.country ||
    job.remote_region ||
    null;

  const location = typeof rawLocation === "string" ? rawLocation.toLowerCase().trim() : "";

  // If no location info, return Worldwide as fallback
  if (!location) {
    return {
      "@type": "Country",
      name: "Worldwide",
    };
  }

  // Handle worldwide/global cases
  if (
    location.includes("worldwide") ||
    location.includes("anywhere") ||
    location.includes("global") ||
    location.includes("international") ||
    location.includes("remote - global") ||
    location.includes("remote - worldwide")
  ) {
    return {
      "@type": "Country",
      name: "Worldwide",
    };
  }

  // Handle single-country/region hints
  if (
    location.includes("united states") ||
    location.includes("usa") ||
    location.includes("us-only") ||
    location.includes("us only") ||
    location === "us"
  ) {
    return {
      "@type": "Country",
      name: "United States",
    };
  }

  if (location.includes("united kingdom") || location.includes("uk") || location === "united kingdom") {
    return {
      "@type": "Country",
      name: "United Kingdom",
    };
  }

  if (location.includes("canada")) {
    return {
      "@type": "Country",
      name: "Canada",
    };
  }

  if (location.includes("europe")) {
    return {
      "@type": "Country",
      name: "Europe",
    };
  }

  if (location.includes("apac") || location.includes("asia pacific")) {
    return {
      "@type": "Country",
      name: "APAC",
    };
  }

  // If we can't reliably map it, return Worldwide as fallback
  return {
    "@type": "Country",
    name: "Worldwide",
  };
}

/**
 * Builds estimatedSalary JSON-LD from job salary data.
 * Google recommends using estimatedSalary for JobPosting schema.
 * Returns undefined if salary data is not available or incomplete.
 */
function buildEstimatedSalary(job: any): any | undefined {
  // Extract salary values
  const min = typeof job.salary_min === "number" ? job.salary_min : undefined;
  const max = typeof job.salary_max === "number" ? job.salary_max : undefined;
  const currency = typeof job.salary_currency === "string" ? job.salary_currency : undefined;
  const periodRaw = typeof job.salary_period === "string" ? job.salary_period.toLowerCase() : "";

  // If no currency OR no min AND no max, return undefined
  if (!currency || (!min && !max)) {
    return undefined;
  }

  // Map salary_period to Schema.org unitText
  let unitText = "YEAR"; // Default fallback

  if (periodRaw.includes("year") || periodRaw.includes("annual")) {
    unitText = "YEAR";
  } else if (periodRaw.includes("month")) {
    unitText = "MONTH";
  } else if (periodRaw.includes("week")) {
    unitText = "WEEK";
  } else if (periodRaw.includes("day")) {
    unitText = "DAY";
  } else if (periodRaw.includes("hour")) {
    unitText = "HOUR";
  }

  // Construct the value object
  const value: any = {
    "@type": "QuantitativeValue",
    unitText,
  };

  if (typeof min === "number") {
    value.minValue = min;
  }
  if (typeof max === "number") {
    value.maxValue = max;
  }

  // If we don't have at least one value, return undefined
  if (!("minValue" in value) && !("maxValue" in value)) {
    return undefined;
  }

  // Construct estimatedSalary object
  return {
    "@type": "MonetaryAmount",
    currency,
    value,
  };
}

/**
 * Builds occupationalCategory from job category or categories data.
 * Maps internal category slugs to human-readable category names.
 * Returns undefined if no category info is available.
 */
function buildOccupationalCategory(job: any): string | undefined {
  // Priority: categories array (first item) > category field
  if (job.categories && Array.isArray(job.categories) && job.categories.length > 0) {
    const categorySlug = job.categories[0];
    return humanizeCategorySlug(categorySlug);
  }

  if (job.category && typeof job.category === "string") {
    return job.category;
  }

  return undefined;
}

/**
 * Helper function to humanize category slugs (imported from lib/jobs/categoryHelpers).
 * This is a placeholder - the actual implementation is in the imported function.
 * Maps slugs like "software-development" to "Software Development".
 */
function humanizeCategorySlug(slug: string): string {
  // Convert kebab-case to Title Case
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Builds skills array from job skills data.
 * Returns undefined if no skills are available.
 * Limits to max 15 skills to keep JSON-LD reasonable.
 */
function buildJobSkills(job: any): string[] | undefined {
  // Use skills array if available
  if (job.skills && Array.isArray(job.skills) && job.skills.length > 0) {
    // Filter out empty/null values and limit to 15
    const validSkills = job.skills
      .filter((skill: any) => typeof skill === "string" && skill.trim().length > 0)
      .slice(0, 15);

    return validSkills.length > 0 ? validSkills : undefined;
  }

  return undefined;
}

/**
 * Builds JobPosting JSON-LD structured data for a job.
 *
 * @param params - Parameters object
 * @param params.job - Job object with required fields: title, slug, id, and optional fields
 * @param params.company - Company object (optional)
 * @param params.siteUrl - Base site URL
 * @param params.companyLogoUrl - Company logo URL (optional, will be computed if company provided)
 * @returns JobPosting JSON-LD object or null if required fields are missing
 */
export function buildJobPostingSchema(params: {
  job: {
    id: string;
    title: string;
    slug: string;
    company?: string | null;
    description_html?: string | null;
    description?: string | null;
    job_summary?: string | null;
    posted_at?: string | null;
    created_at?: string | null;
    source_posted_at?: string | null;
    expires_at?: string | null;
    employment_type?: string | null;
    location?: string | null;
    region?: string | null;
    country?: string | null;
    remote_region?: string | null;
    salary_min?: number | null;
    salary_max?: number | null;
    salary_currency?: string | null;
    salary_period?: string | null;
    categories?: string[] | null;
    category?: string | null;
    skills?: string[] | null;
  };
  company?: {
    name: string;
    slug?: string | null;
    website_url?: string | null;
    logo_url?: string | null;
    domain?: string | null;
  } | null;
  siteUrl: string;
  companyLogoUrl?: string | null;
}): Record<string, unknown> | null {
  const { job, company, siteUrl, companyLogoUrl } = params;

  // Required fields check
  if (!job?.title || !job?.slug || !job?.id) {
    return null;
  }

  const url = `${siteUrl}/jobs/${job.slug}`;

  // Extract plain text description
  // Priority: job_summary (already plain text) > description_html (strip HTML) > description (may be HTML)
  let plainDescription = "";
  if (job.job_summary) {
    plainDescription = job.job_summary.trim();
  } else if (job.description_html) {
    plainDescription = stripHtml(job.description_html).trim();
  } else if (job.description) {
    plainDescription = stripHtml(job.description).trim();
  }

  // Limit description to 5000 characters as per requirements
  const descriptionText = plainDescription.slice(0, 5000) || job.title;

  // Determine datePosted: source_posted_at > posted_at > created_at
  const datePosted =
    formatDateForSchema(job.source_posted_at) ||
    formatDateForSchema(job.posted_at) ||
    formatDateForSchema(job.created_at);

  // Determine validThrough: expires_at > computed (datePosted + 30 days)
  const validThrough =
    formatDateForSchema(job.expires_at) || computeValidThrough(datePosted);

  // Map employment type
  const employmentType = mapEmploymentTypeToSchemaOrg(job.employment_type);

  // Build company logo URL (use provided or compute from company)
  let logoUrl: string | null = companyLogoUrl ?? null;
  if (!logoUrl && company) {
    logoUrl = getCompanyLogoUrl({
      logo_url: company.logo_url ?? null,
      domain: company.domain ?? null,
    });
  }

  // Build hiring organization
  const companyName = company?.name || job.company || undefined;
  const hiringOrganization: Record<string, unknown> | undefined = companyName
    ? {
        "@type": "Organization",
        name: companyName,
        url:
          company?.website_url ||
          (company?.slug ? `${siteUrl}/companies/${company.slug}` : undefined),
        ...(logoUrl && { logo: logoUrl }),
      }
    : undefined;

  // Build jobLocation (Place with PostalAddress)
  const jobLocation = {
    "@type": "Place" as const,
    address: {
      "@type": "PostalAddress" as const,
      addressLocality: job.location || "Remote",
    },
  };

  // Build the JSON-LD object
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: descriptionText,
    ...(datePosted && { datePosted }),
    ...(validThrough && { validThrough }),
    ...(employmentType && { employmentType }),
    jobLocationType: "TELECOMMUTE",
    jobLocation,
    ...(hiringOrganization && { hiringOrganization }),
    identifier: {
      "@type": "PropertyValue",
      name: companyName || "WorkAnywhere.pro",
      value: job.id,
    },
    url,
  };

  // Add applicantLocationRequirements if we can infer it
  const applicantLocationRequirements = inferApplicantLocationRequirements(job);
  if (applicantLocationRequirements) {
    schema.applicantLocationRequirements = applicantLocationRequirements;
  }

  // Add estimatedSalary if salary data exists
  const estimatedSalary = buildEstimatedSalary(job);
  if (estimatedSalary) {
    schema.estimatedSalary = estimatedSalary;
  }

  // Add occupationalCategory if category data exists
  const occupationalCategory = buildOccupationalCategory(job);
  if (occupationalCategory) {
    schema.occupationalCategory = occupationalCategory;
  }

  // Add skills if available
  const skills = buildJobSkills(job);
  if (skills && skills.length > 0) {
    schema.skills = skills;
  }

  return schema;
}

/**
 * Builds Organization JSON-LD structured data for a company.
 *
 * @param params - Parameters object
 * @param params.company - Company object with required fields: name, slug, and optional fields
 * @param params.siteUrl - Base site URL
 * @param params.companyLogoUrl - Company logo URL (optional, will be computed if company provided)
 * @returns Organization JSON-LD object
 */
export function buildOrganizationSchema(params: {
  company: {
    name: string;
    slug: string;
    website_url?: string | null;
    careers_url?: string | null;
    logo_url?: string | null;
    domain?: string | null;
    description?: string | null;
    tagline?: string | null;
    founded_year?: number | null;
    headquarters?: string | null;
    team_size?: string | null;
    linkedin_url?: string | null;
  };
  siteUrl: string;
  companyLogoUrl?: string | null;
}): Record<string, unknown> {
  const { company, siteUrl, companyLogoUrl } = params;

  const url = `${siteUrl}/companies/${company.slug}`;

  // Build sameAs array from available URLs
  const sameAs: string[] = [];
  if (company.website_url) {
    sameAs.push(company.website_url);
  }
  if (company.careers_url) {
    sameAs.push(company.careers_url);
  }
  if (company.linkedin_url) {
    sameAs.push(company.linkedin_url);
  }

  // Build company logo URL (use provided or compute from company)
  let logoUrl: string | null = companyLogoUrl ?? null;
  if (!logoUrl) {
    logoUrl = getCompanyLogoUrl({
      logo_url: company.logo_url ?? null,
      domain: company.domain ?? null,
    });
  }

  // Build the JSON-LD object
  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: company.name,
    url,
    ...(logoUrl && { logo: logoUrl }),
    ...(company.description && { description: company.description }),
    ...(company.tagline && !company.description && { description: company.tagline }),
    ...(sameAs.length > 0 && { sameAs }),
    ...(company.founded_year && {
      foundingDate: String(company.founded_year),
    }),
    ...(company.headquarters && {
      address: {
        "@type": "PostalAddress",
        addressLocality: company.headquarters,
      },
    }),
    ...(company.team_size && { numberOfEmployees: company.team_size }),
  };

  return schema;
}

/**
 * Region labels mapping for structured data.
 * Maps internal region keys to human-readable labels for Schema.org.
 */
const REGION_LABELS: Record<string, string> = {
  global: "Global",
  apac: "APAC",
  north_america: "North America",
  europe: "Europe",
  latin_america: "Latin America",
  africa: "Africa",
  middle_east: "Middle East",
};

/**
 * Remote level labels mapping for structured data.
 * Maps internal remote level keys to Title Case labels for Schema.org.
 */
const REMOTE_LEVEL_LABELS: Record<string, string> = {
  remote_first: "Remote-first",
  remote_friendly: "Remote-friendly",
  hybrid: "Hybrid",
  office_first: "Office-first",
  unknown: "Unknown",
};

/**
 * Builds enhanced Organization JSON-LD structured data for a company with insights.
 * This function extends buildOrganizationSchema with remote hiring insights data.
 *
 * @param input - CompanyWithInsights object containing company and insights data
 * @returns Organization JSON-LD object enriched with insights
 */
export function buildCompanyJsonLd(input: {
  company: {
    id: string;
    name: string;
    slug: string;
    domain?: string | null;
    website_url?: string | null;
    careers_url?: string | null;
    logo_url?: string | null;
    description?: string | null;
    tagline?: string | null;
    founded_year?: number | null;
    headquarters?: string | null;
    team_size?: string | null;
    linkedin_url?: string | null;
  };
  insights: {
    remoteLevel?: 'remote_first' | 'remote_friendly' | 'hybrid' | 'office_first' | 'unknown';
    hiringRegions?: string[];
    hiringStatus?: 'active' | 'steady' | 'quiet' | 'paused' | 'unknown';
    totalOpenPositions?: number;
  } | null;
}): Record<string, unknown> {
  const { company, insights } = input;
  const siteUrl = getSiteUrl();

  // Build base Organization schema using existing helper
  const baseSchema = buildOrganizationSchema({
    company: {
      name: company.name,
      slug: company.slug,
      website_url: company.website_url ?? null,
      careers_url: company.careers_url ?? null,
      logo_url: company.logo_url ?? null,
      domain: company.domain ?? null,
      description: company.description ?? null,
      tagline: company.tagline ?? null,
      founded_year: company.founded_year ?? null,
      headquarters: company.headquarters ?? null,
      team_size: company.team_size ?? null,
      linkedin_url: company.linkedin_url ?? null,
    },
    siteUrl,
    companyLogoUrl: null, // Will be computed in buildOrganizationSchema
  });

  // Add @id field to the Organization schema
  const companyUrl = `${siteUrl}/companies/${company.slug}`;
  baseSchema["@id"] = `${companyUrl}#organization`;

  // Enhance with insights data if available
  if (insights) {
    // Add areaServed from hiring_regions
    if (insights.hiringRegions && insights.hiringRegions.length > 0) {
      const regionLabels = insights.hiringRegions
        .map((r) => REGION_LABELS[r] ?? r)
        .filter(Boolean);
      if (regionLabels.length > 0) {
        baseSchema.areaServed = regionLabels;
      }
    }

    // Build additionalProperty array for insights
    const additional: Array<Record<string, unknown>> = [];

    if (insights.remoteLevel && insights.remoteLevel !== 'unknown') {
      // Convert snake_case remote level to Title Case label
      const remoteLevelLabel = REMOTE_LEVEL_LABELS[insights.remoteLevel] || insights.remoteLevel;
      additional.push({
        "@type": "PropertyValue",
        name: "remoteLevel",
        value: remoteLevelLabel,
      });
    }

    if (insights.hiringStatus && insights.hiringStatus !== 'unknown') {
      additional.push({
        "@type": "PropertyValue",
        name: "hiringStatus",
        value: insights.hiringStatus,
      });
    }

    if (typeof insights.totalOpenPositions === "number" && insights.totalOpenPositions > 0) {
      additional.push({
        "@type": "PropertyValue",
        name: "totalOpenPositions",
        value: insights.totalOpenPositions,
      });
    }

    if (additional.length > 0) {
      baseSchema.additionalProperty = additional;
    }
  }

  return baseSchema;
}

/**
 * @deprecated Use buildJobPostingSchema instead. This function is kept for backward compatibility.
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
  const siteUrl = getSiteUrl();
  return buildJobPostingSchema({
    job: {
      ...job,
      id: job.slug, // Fallback to slug for backward compatibility
    },
    company,
    siteUrl,
    companyLogoUrl: company?.logo_url ?? null,
  });
}

