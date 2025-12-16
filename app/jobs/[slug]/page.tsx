import { createServerClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { CompanyLogo } from "../../components/company-logo";
import { Card } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { NewsletterCard } from "../../components/newsletter-card";
import { ShareJobButtons } from "../../components/share-job-buttons";
import { Tooltip, TooltipTrigger, TooltipContent } from "../../components/ui/tooltip";
import { buildMetaDescription, buildJobPostingSchema } from "@/lib/seo";
import { normalizeEmploymentType, formatJobDate } from "@/lib/formatters";
import { stripHtml, decodeHtmlEntities } from "@/lib/html";
import { differenceInDays } from "date-fns";
import { getSlugForSkillLabel } from "@/lib/remoteJobsConfig";
import { getSiteUrl } from "@/lib/site";
import { getHomepageOgImageUrl } from "@/lib/seo/og-images";
import JobAnalytics from "./client";
import { ApplyButton } from "@/components/job-apply-button";
import { getJobLogoUrl } from "@/lib/logo-utils";
import { humanizeCategorySlug } from "@/lib/jobs/categoryHelpers";
import { getCompanyWebsite } from "@/lib/companies/domain-utils";
import { getCanonical } from "@/lib/seo/canonical";
import { Breadcrumbs } from "@/lib/seo/breadcrumbs";
import { jobPostingJsonLd } from "@/lib/seo/jsonld";
import { getSkillPath, isKnownSkill } from "@/lib/programmatic/data/skill-map";
import { isCanonicalRoleEnabled } from "@/lib/programmatic/data/canonical-roles";

function buildJobTitle(jobTitle: string, companyName: string | null, location: string | null): string {
  const brand = "WorkAnywhere.pro";

  const base = companyName
    ? `${jobTitle} at ${companyName} – Remote${location ? ` (${location})` : ""} | ${brand}`
    : `${jobTitle} – Remote${location ? ` (${location})` : ""} | ${brand}`;

  // If it's already short enough, use it.
  if (base.length <= 60) return base;

  const shorter = `${jobTitle} – Remote | ${brand}`;
  if (shorter.length <= 60) return shorter;

  const minimal = `${jobTitle} | ${brand}`;
  // As a final fallback, just hard-truncate to 60 chars.
  return minimal.length <= 60 ? minimal : minimal.slice(0, 60);
}

/**
 * Formats salary data into a human-readable string.
 * Returns null if salary data is incomplete or missing.
 */
function formatSalary(job: any): string | null {
  const min = typeof job.salary_min === "number" ? job.salary_min : null;
  const max = typeof job.salary_max === "number" ? job.salary_max : null;
  const currency = job.salary_currency?.trim() || null;
  const period = job.salary_period?.trim() || null;

  // If no currency or no salary values, return null
  if (!currency || (!min && !max)) {
    return null;
  }

  // Format currency symbol
  const currencySymbol = currency === "USD" ? "$" : currency === "EUR" ? "€" : currency === "GBP" ? "£" : currency;

  // Format the range or single value
  let salaryText = "";
  if (min && max) {
    // Format range: "$80k–$120k"
    const minFormatted = min >= 1000 ? `${Math.round(min / 1000)}k` : min.toString();
    const maxFormatted = max >= 1000 ? `${Math.round(max / 1000)}k` : max.toString();
    salaryText = `${currencySymbol}${minFormatted}–${currencySymbol}${maxFormatted}`;
  } else if (min) {
    // Only min: "$80k+"
    const minFormatted = min >= 1000 ? `${Math.round(min / 1000)}k` : min.toString();
    salaryText = `${currencySymbol}${minFormatted}+`;
  } else if (max) {
    // Only max: "up to $120k"
    const maxFormatted = max >= 1000 ? `${Math.round(max / 1000)}k` : max.toString();
    salaryText = `up to ${currencySymbol}${maxFormatted}`;
  }

  return salaryText;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const siteUrl = getSiteUrl();
  const canonicalUrl = getCanonical(`/jobs/${slug}`);

  try {
    const supabase = createServerClient();
    let job: any = null;
    let error: any = null;

    try {
      const result = await supabase
        .from("jobs")
        .select("id, slug, title, location, job_summary, company_id, company_slug, company")
        .eq("slug", slug)
        .maybeSingle();

      job = result.data;
      error = result.error;
    } catch (err: unknown) {
      // Classify the error
      const errorMessage = err instanceof Error ? err.message : String(err);
      const errorCode = (err as any)?.code;

      // Check if this is a schema error (missing column)
      const isSchemaError =
        errorCode === "42703" || // PostgreSQL error code for "column does not exist"
        (errorMessage.toLowerCase().includes("column") &&
          errorMessage.toLowerCase().includes("does not exist"));

      if (isSchemaError) {
        console.error(
          `❌ SCHEMA_ERROR: Missing column in jobs table while generating metadata for slug: ${slug}`
        );
        console.error(`Error details: ${errorMessage}`);
        console.error(`Error code: ${errorCode || "N/A"}`);

        // Re-throw to trigger outer catch block
        throw new Error(
          `Database schema error: A required column is missing from the jobs table.`
        );
      }

      // For other errors, log and re-throw
      console.error(`Error generating metadata for slug ${slug}:`, err);
      throw err;
    }

    if (error || !job) {
      // Build dynamic OG image URL even for error case
      const errorOgImageUrl =
        `${siteUrl}/api/og/job` +
        `?title=${encodeURIComponent("Job not found")}` +
        `&company=${encodeURIComponent("WorkAnywhere.pro")}`;

      // NOTE: Twitter/X sering gagal render dynamic OG image per-job.
      //       Karena itu, untuk twitter:image kita pakai static homepage OG image
      //       yang sudah terbukti muncul di Twitter.
      //       Platform lain (LinkedIn/WhatsApp/Slack) tetap pakai og:image dinamis.
      const twitterImageUrl = getHomepageOgImageUrl();

      return {
        title: "Job not found – WorkAnywhere.pro",
        description: "The job you're looking for may have expired or been removed.",
        alternates: {
          canonical: canonicalUrl,
        },
        openGraph: {
          title: "Job not found – WorkAnywhere.pro",
          description: "The job you're looking for may have expired or been removed.",
          url: canonicalUrl,
          images: [errorOgImageUrl],
        },
        twitter: {
          card: "summary_large_image",
          title: "Job not found – WorkAnywhere.pro",
          description: "The job you're looking for may have expired or been removed.",
          images: [twitterImageUrl],
          site: "@WorkAnywherePro",
          creator: "@WorkAnywherePro",
        },
      };
    }

    // Fetch company name with fallback: joined company > jobs.company text field
    let companyName = "WorkAnywhere.pro";
    if (job.company_id) {
      const { data: companyData } = await supabase
        .from("companies")
        .select("name")
        .eq("id", job.company_id)
        .maybeSingle();
      if (companyData?.name) {
        companyName = companyData.name;
      }
    } else if (job.company_slug) {
      const { data: companyData } = await supabase
        .from("companies")
        .select("name")
        .eq("slug", job.company_slug)
        .maybeSingle();
      if (companyData?.name) {
        companyName = companyData.name;
      }
    }
    // Fallback to jobs.company text field if no joined company found
    if (companyName === "WorkAnywhere.pro" && job.company?.trim()) {
      companyName = job.company.trim();
    }

    const location = job.location || "Remote";
    
    // Build title using helper function for length-safe titles
    const title = buildJobTitle(job.title, companyName !== "WorkAnywhere.pro" ? companyName : null, location !== "Remote" ? location : null);
    
    // Build description: prefer cleaned/truncated job_summary, fallback to default
    const fallback = `View remote job ${job.title} at ${companyName} on WorkAnywhere.pro.`;
    const description = buildMetaDescription(job.job_summary, fallback);

    // Build OG image URL: use dynamic OG endpoint with title and company only
    // Favicon globe is handled locally in /api/og/job route, no external logo needed
    const ogImageUrl =
      `${siteUrl}/api/og/job` +
      `?title=${encodeURIComponent(job.title)}` +
      `&company=${encodeURIComponent(companyName)}`;

    // NOTE: Twitter/X sering gagal render dynamic OG image per-job.
    //       Karena itu, untuk twitter:image kita pakai static homepage OG image
    //       yang sudah terbukti muncul di Twitter.
    //       Platform lain (LinkedIn/WhatsApp/Slack) tetap pakai og:image dinamis.
    const twitterImageUrl = getHomepageOgImageUrl();

    return {
      title,
      description,
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        type: "article",
        siteName: "WorkAnywhere.pro",
        images: [ogImageUrl],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [twitterImageUrl],
        site: "@WorkAnywherePro",
        creator: "@WorkAnywherePro",
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);

    // Build dynamic OG image URL even for error case
    const errorOgImageUrl =
      `${siteUrl}/api/og/job` +
      `?title=${encodeURIComponent("Job not found")}` +
      `&company=${encodeURIComponent("WorkAnywhere.pro")}`;

    // NOTE: Twitter/X sering gagal render dynamic OG image per-job.
    //       Karena itu, untuk twitter:image kita pakai static homepage OG image
    //       yang sudah terbukti muncul di Twitter.
    //       Platform lain (LinkedIn/WhatsApp/Slack) tetap pakai og:image dinamis.
    const twitterImageUrl = getHomepageOgImageUrl();

    return {
      title: "Job not found – WorkAnywhere.pro",
      description: "The job you're looking for may have expired or been removed.",
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: "Job not found – WorkAnywhere.pro",
        description: "The job you're looking for may have expired or been removed.",
        url: canonicalUrl,
        images: [errorOgImageUrl],
      },
      twitter: {
        card: "summary_large_image",
        title: "Job not found – WorkAnywhere.pro",
        description: "The job you're looking for may have expired or been removed.",
        images: [twitterImageUrl],
        site: "@WorkAnywherePro",
        creator: "@WorkAnywherePro",
      },
    };
  }
}

export default async function JobDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = createServerClient();

  // Fetch job with company join
  let data: any = null;
  let error: any = null;

  try {
    const result = await supabase
      .from("jobs")
      .select(`
        *,
        id, slug, title, apply_url, posted_at,
        source, source_job_id,
        ats_provider, ashby_id, ats_key,
        company_id,
        company_slug,
        company_logo,
        job_summary,
        job_perks,
        skills,
        description_html,
        source_posted_at,
        companies (
          id,
          name,
          slug,
          domain,
          description,
          remote_policy,
          industry,
          team_size,
          headquarters,
          website_url,
          logo_url,
          open_positions_count,
          culture,
          benefits,
          company_values,
          ats_provider,
          ats_key
        )
      `)
      .eq("slug", slug)
      .maybeSingle();

    data = result.data;
    error = result.error;
  } catch (err: unknown) {
    // Classify the error
    const errorMessage = err instanceof Error ? err.message : String(err);
    const errorCode = (err as any)?.code;

    // Check if this is a schema error (missing column)
    const isSchemaError =
      errorCode === "42703" || // PostgreSQL error code for "column does not exist"
      (errorMessage.toLowerCase().includes("column") &&
        errorMessage.toLowerCase().includes("does not exist"));

    if (isSchemaError) {
      console.error(
        `❌ SCHEMA_ERROR: Missing column in jobs table while fetching job by slug: ${slug}`
      );
      console.error(`Error details: ${errorMessage}`);
      console.error(`Error code: ${errorCode || "N/A"}`);

      // Re-throw to show 500 error instead of "Job not found"
      throw new Error(
        `Database schema error: A required column is missing from the jobs table. Please contact support.`
      );
    }

    // For other errors, log and re-throw
    console.error(`Error fetching job by slug ${slug}:`, err);
    throw err;
  }

  if (error) {
    console.error(error);
  }

  if (!data) {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="max-w-md px-4 text-center">
          <h1 className="text-2xl font-semibold mb-2">Job not found</h1>
          <p className="text-muted-foreground text-sm">
            The job you're looking for may have expired or been removed.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block text-xs text-primary hover:text-primary/80 transition-colors"
          >
            ← Back to jobs
          </Link>
        </div>
      </main>
    );
  }

  const job = data as any;

  // Extract company from joined data
  // Supabase join dengan .maybeSingle() returns object directly, not array
  // Note: companies is typed as array by Supabase, but it's actually a single object or null
  const company = Array.isArray(job?.companies) ? job.companies[0] : job?.companies || null;

  // Derive company display name and slug with fallback logic
  // Priority: joined company object > jobs.company text field
  const displayCompanyName = company?.name?.trim() || job.company?.trim() || null;
  const displayCompanySlug = company?.slug || job.company_slug || null;

  // Fetch similar jobs
  let similarJobs: Array<{
    id: string;
    title: string;
    company: string;
    slug: string;
    location: string | null;
    employment_type: string | null;
    posted_at: string;
    company_id: string | null;
    companies: {
      id: string;
      name: string;
      slug: string | null;
      domain: string | null;
      logo_url: string | null;
    } | null;
  }> = [];

  try {
    // Fetch similar jobs without embedded relation
    let similarJobRows: Array<{
      id: string;
      title: string;
      company: string;
      slug: string;
      location: string | null;
      employment_type: string | null;
      posted_at: string;
      company_id: string | null;
    }> = [];

    // First try to fetch by company_id (highest priority)
    if (job.company_id) {
      const { data: companyJobs } = await supabase
        .from("jobs")
        .select("id, title, company, slug, location, employment_type, posted_at, company_id")
        .eq("company_id", job.company_id)
        .neq("id", job.id)
        .order("posted_at", { ascending: false })
        .limit(6);

      if (companyJobs && companyJobs.length > 0) {
        similarJobRows = companyJobs;
      }
    }

    // If not enough results, try to fetch by category, location, or employment_type
    if (similarJobRows.length < 6) {
      const conditions: string[] = [];
      
      if (job.category) {
        conditions.push(`category.eq.${job.category}`);
      }
      if (job.location) {
        conditions.push(`location.eq.${job.location}`);
      }
      if (job.employment_type) {
        conditions.push(`employment_type.eq.${job.employment_type}`);
      }

      if (conditions.length > 0) {
        const excludeIds = new Set([job.id, ...similarJobRows.map(j => j.id)]);
        
        const { data: fallbackJobs } = await supabase
          .from("jobs")
          .select("id, title, company, slug, location, employment_type, posted_at, company_id")
          .neq("id", job.id)
          .or(conditions.join(","))
          .order("posted_at", { ascending: false })
          .limit(12); // Fetch more to account for filtering

        if (fallbackJobs) {
          // Filter out any duplicates and the current job
          const newJobs = fallbackJobs
            .filter(j => !excludeIds.has(j.id))
            .slice(0, 6 - similarJobRows.length);
          similarJobRows = [...similarJobRows, ...newJobs].slice(0, 6);
        }
      }
    }

    // If we have similar jobs, fetch companies separately
    if (similarJobRows.length > 0) {
      const companyIds = [
        ...new Set(
          similarJobRows
            .map((j) => j.company_id)
            .filter((id): id is string => !!id)
        ),
      ];

      // Fetch companies by ID (like homepage pattern)
      let companiesById: Record<string, { id: string; name: string; slug: string | null; domain: string | null; logo_url: string | null }> = {};

      if (companyIds.length > 0) {
        const { data: companies } = await supabase
          .from("companies")
          .select("id, name, slug, domain, logo_url")
          .in("id", companyIds);

        if (companies) {
          companiesById = companies.reduce((acc, c) => {
            acc[c.id] = c;
            return acc;
          }, {} as typeof companiesById);
        }
      }

      // Also fetch all companies for name-based matching (like homepage)
      const { data: allCompanies } = await supabase
        .from("companies")
        .select("id, name, slug, domain, logo_url");

      // Build name-based lookup map with normalized company names (like homepage)
      function normalizeCompanyName(name: string): string {
        return name
          .toLowerCase()
          .replace(/\s+(inc|llc|ltd|limited|co|corporation|corp)\.?$/gi, '')
          .trim();
      }

      const companiesByName: Record<string, { id: string; name: string; slug: string | null; domain: string | null; logo_url: string | null }> = {};
      if (allCompanies?.length) {
        allCompanies.forEach((company) => {
          if (company.name) {
            const normalizedName = normalizeCompanyName(company.name);
            companiesByName[normalizedName] = company;
          }
        });
      }

      // Build similarJobs array by injecting companies field (matching homepage pattern)
      // Priority: company_id match, then name-based match
      similarJobs = similarJobRows.map((row) => {
        let matchedCompany: { id: string; name: string; slug: string | null; domain: string | null; logo_url: string | null } | null = null;
        
        // First try company_id match
        if (row.company_id && companiesById[row.company_id]) {
          matchedCompany = companiesById[row.company_id];
        } else if (row.company) {
          // Fallback to name-based matching (like homepage)
          const normalizedJobCompany = normalizeCompanyName(row.company);
          matchedCompany = normalizedJobCompany ? companiesByName[normalizedJobCompany] ?? null : null;
        }

        return {
          ...row,
          companies: matchedCompany, // Use 'companies' plural to match homepage pattern
        };
      });
    }
  } catch (error) {
    console.error("Error fetching similar jobs:", error);
  }

  function getRemotePolicyVariant(remotePolicy: string | null): "success" | "info" | "warning" {
    if (!remotePolicy) return "info";
    const policy = remotePolicy.toUpperCase();
    if (policy === "FULLY REMOTE") return "success";
    if (policy === "REMOTE-FRIENDLY") return "info";
    if (policy === "HYBRID") return "warning";
    return "info";
  }

  function displayOrDash(value?: string | number | null): string {
    if (value === null || value === undefined) return "—";
    const str = String(value).trim();
    return str.length ? str : "—";
  }

  function formatOpenPositions(count: number | null | undefined): string {
    const n = count ?? 0;
    if (n === 0) return "No open positions";
    if (n === 1) return "1 open position";
    return `${n} open positions`;
  }

  function getShortDescription(company: any): string {
    // Check if short_description field exists (for future use)
    if (company.short_description) return company.short_description;
    
    // If no description, return empty string
    if (!company.description) return "";
    
    // Extract first paragraph by splitting on double newlines or single newline
    const firstParagraph = company.description.split("\n\n")[0] || company.description.split("\n")[0] || company.description;
    
    return firstParagraph.trim();
  }

  // Format posted date
  const formattedPostedAt = formatJobDate(job.posted_at);

  // Calculate job age for warning banner
  const postedAt = job.source_posted_at ?? job.posted_at ?? job.created_at;
  const ageDays = postedAt ? differenceInDays(new Date(), new Date(postedAt)) : null;

  // Format apply before date if exists
  const applyBeforeDate = job.apply_before || job.expires_at ? new Date(job.apply_before || job.expires_at) : null;
  const formattedApplyBefore = applyBeforeDate
    ? applyBeforeDate.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  // Share URLs
  const baseUrl = getSiteUrl();
  const jobUrl = `${baseUrl}/jobs/${job.slug}`;
  const shareText = `${job.title} at ${company?.name || job.company || "Remote company"}`;

  // Generate JobPosting JSON-LD structured data
  const siteUrl = getSiteUrl();
  // Company logo priority (for company card and JSON-LD):
  // 1) company.logo_url (from companies table - highest priority)
  // 2) job.company_logo (sanitized - no Remotive)
  // 3) Google favicon from domain
  const companyLogoUrl = getJobLogoUrl(job, company);

  const jobPostingSchema = buildJobPostingSchema({
    job: {
      id: job.id,
      title: job.title,
      slug: job.slug,
      company: job.company ?? null,
      description_html: job.description_html ?? null,
      description: job.description ?? null,
      job_summary: job.job_summary ?? null,
      posted_at: job.posted_at ?? null,
      created_at: job.created_at ?? null,
      source_posted_at: job.source_posted_at ?? null,
      expires_at: job.expires_at ?? null,
      employment_type: job.employment_type ?? null,
      location: job.location ?? null,
      region: job.region ?? null,
      country: job.country ?? null,
      remote_region: job.remote_region ?? null,
      salary_min: job.salary_min ?? null,
      salary_max: job.salary_max ?? null,
      salary_currency: job.salary_currency ?? null,
      salary_period: job.salary_period ?? null,
      categories: job.categories ?? null,
      category: job.category ?? null,
      skills: job.skills ?? null,
    },
    company: company
      ? {
          name: company.name,
          slug: company.slug ?? null,
          website_url: company.website_url ?? null,
          logo_url: company.logo_url ?? null,
          domain: company.domain ?? null,
        }
      : null,
    siteUrl,
    companyLogoUrl,
  });

  // MetaRow helper component
  function MetaRow({ label, value }: { label: string; value: string | null | undefined }) {
    if (!value) return null;
    return (
      <div className="flex justify-between items-start gap-4">
        <span className="text-muted-foreground text-sm">{label}</span>
        <span className="text-sm font-medium text-right">{value}</span>
      </div>
    );
  }

  // Remote Company Insights helper
  interface RemoteCompanyInsights {
    headquarters?: string;
    typicalHours?: string;
    hiresIn?: string;
    teamStyle?: string;
  }

  function buildRemoteCompanyInsights(company: any, job: any): RemoteCompanyInsights {
    const insights: RemoteCompanyInsights = {};

    // 1) Headquarters
    // Parse headquarters field which may be in format "City, Country" or just "Country"
    if (company.headquarters) {
      insights.headquarters = company.headquarters;
    } else if (company.remote_policy?.toLowerCase().includes("remote")) {
      insights.headquarters = "Distributed / remote-first";
    }

    // 2) Hires in
    // Use location, remote_region, or region fields
    const regionSource = job.location ?? job.remote_region ?? job.region ?? null;

    if (regionSource) {
      const v = regionSource.toLowerCase();
      if (v.includes("world") || v.includes("global") || v.includes("anywhere")) {
        insights.hiresIn = "Global";
      } else if (v.includes("north america") || v.includes("united states") || v.includes("us only") || v === "united states" || v === "usa") {
        insights.hiresIn = "US / North America";
      } else if (v.includes("europe") || v.includes("emea") || v.includes("eu only")) {
        insights.hiresIn = "Europe / EMEA";
      } else if (v.includes("apac") || v.includes("asia") || v.includes("asia-pacific")) {
        insights.hiresIn = "APAC";
      }
    }

    // 3) Typical working hours
    // Use headquarters to approximate timezone
    const headquarters = company.headquarters?.toLowerCase();
    if (headquarters) {
      if (["united states", "canada", "usa", "san francisco", "new york", "austin", "seattle", "denver"].some((c) => headquarters.includes(c))) {
        insights.typicalHours = "Roughly US business hours";
      } else if (
        ["united kingdom", "germany", "france", "netherlands", "spain", "europe", "london", "berlin", "paris", "amsterdam"].some(
          (c) => headquarters.includes(c)
        )
      ) {
        insights.typicalHours = "Roughly European business hours";
      } else if (["singapore", "japan", "australia", "new zealand", "asia", "sydney", "tokyo"].some((c) =>
        headquarters.includes(c)
      )) {
        insights.typicalHours = "Roughly APAC business hours";
      }
    }

    if (!insights.typicalHours && insights.hiresIn === "Global" && company.remote_policy?.toLowerCase().includes("remote")) {
      insights.typicalHours = "Flexible / varies by team";
    }

    // 4) Team style
    // Derive from remote flags
    const remotePolicy = company.remote_policy?.toLowerCase() ?? "";
    const remoteType = job.remote_type?.toLowerCase() ?? "";

    if (remotePolicy.includes("fully remote") || (remoteType.includes("remote") && insights.hiresIn === "Global")) {
      insights.teamStyle = "Async-ish, remote-first";
    } else if (remotePolicy.includes("hybrid") || remoteType.includes("hybrid")) {
      insights.teamStyle = "Hybrid with regular meetings";
    } else if ((remotePolicy.includes("remote") || remoteType.includes("remote")) && insights.hiresIn && insights.hiresIn !== "Global") {
      insights.teamStyle = "Remote, but timezone-sensitive";
    }

    return insights;
  }

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JobAnalytics jobSlug={job.slug} companySlug={job.company_slug || company?.slug} source={job.source} />
      {/* JSON-LD JobPosting Schema */}
      {(() => {
        const jsonLd = jobPostingJsonLd({
          id: job.id,
          title: job.title,
          slug: job.slug,
          description: job.description_html,
          job_summary: job.job_summary,
          posted_at: job.posted_at,
          created_at: job.created_at,
          expires_at: null,
          employment_type: job.employment_type,
          location: job.location,
          company: company?.name || job.company,
          company_slug: company?.slug || job.company_slug,
          salary_min: job.salary_min,
          salary_max: job.salary_max,
          salary_currency: job.salary_currency,
          salary_period: job.salary_period,
        });
        return jsonLd ? (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
          />
        ) : null;
      })()}
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Breadcrumbs
          segments={[
            { label: "Home", href: "/" },
            { label: "Jobs" },
            ...(company?.slug
              ? [{ label: company.name, href: `/companies/${company.slug}` }]
              : []),
            { label: job.title, href: `/jobs/${job.slug}` },
          ]}
        />

        {/* Job Header */}
        <div className="space-y-3">
          {/* Title */}
          <h1 className="text-3xl md:text-4xl font-bold text-foreground tracking-tight">
            {job.title}
          </h1>

          {/* ATS Badge (existing green banner) */}
          {job.is_ats && (
            <div className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700">
              <ShieldCheck className="h-3 w-3" />
              This listing is synced directly from the company ATS.
            </div>
          )}

          {/* Salary Line */}
          {(() => {
            const salaryText = formatSalary(job);
            if (!salaryText) return null;

            return (
              <p className="text-sm text-muted-foreground">
                {salaryText}
                {job.salary_period && (
                  <> / {job.salary_period.toLowerCase()}</>
                )}
              </p>
            );
          })()}
        </div>

        {/* 2-column layout: main content + sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] gap-8 items-start">
          {/* Left: Main Content */}
          <div className="space-y-8">
            {/* Enrichment Card - Display above Full Job Description */}
            {(() => {
              const hasSummary = job.job_summary && job.job_summary.trim().length > 0;
              const hasPerks = job.job_perks && job.job_perks.trim().length > 0;
              const hasSkills = Array.isArray(job.skills) && job.skills.length > 0;
              const hasEnrichment = hasSummary || hasPerks || hasSkills;

              return hasEnrichment ? (
                <div className="mb-8 space-y-6 rounded-2xl border border-border bg-card/60 p-6">
                  {hasSummary && (
                    <section>
                      <h2 className="text-lg font-semibold mb-2">Role Overview</h2>
                      <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                        {job.job_summary}
                      </p>
                    </section>
                  )}

                  {hasPerks && (
                    <section className="space-y-2">
                      <h3 className="text-sm font-semibold">Perks &amp; Benefits</h3>
                      <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                        {job.job_perks}
                      </p>
                    </section>
                  )}
                </div>
              ) : null;
            })()}

            {/* Full Job Description */}
            {(() => {
              return (
                <>
                  {/* Warning banner for old jobs */}
                  {ageDays !== null && ageDays > 90 && (
                    <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-xs text-amber-200 md:text-sm">
                      ⚠️ This job was posted over {Math.floor(ageDays / 30)} months ago and may no longer be open.
                      We recommend checking the company&apos;s site for the latest status.
                    </div>
                  )}

                  <section className="space-y-4">
                    <h2 className="text-lg font-semibold mb-4">Full Job Description</h2>

                    {job.description_html ? (
                      <div
                        className="prose prose-invert max-w-none text-[15px] leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: decodeHtmlEntities(job.description_html) }}
                      />
                    ) : job.description ? (
                      <p className="text-slate-200 text-[15px] leading-relaxed whitespace-pre-line">
                        {job.description}
                      </p>
                    ) : (
                      <p className="text-slate-400 text-sm">
                        Job description is not available for this listing yet.
                      </p>
                    )}
                  </section>
                </>
              );
            })()}

            {/* Apply Section */}
            {job.apply_url ? (
              <div className="mt-8">
                <ApplyButton
                  jobSlug={job.slug}
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 h-10 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring w-full md:w-auto"
                >
                  Apply on original site
                </ApplyButton>
              </div>
            ) : (
              <div className="mt-8 p-4 rounded-xl border border-border bg-muted/30 text-sm text-muted-foreground">
                This position is no longer accepting applications.
              </div>
            )}

            {/* TODO: Phase 3D Enhancement - Related Roles Section
                When job schema includes explicit role mapping field (e.g., programmaticRoleSlug, role_slug),
                integrate RelatedRoles component here to show "Similar Remote Roles" section.
                
                Example implementation:
                - Check if job has explicit role slug field
                - If available, render: <RelatedRoles slug={job.programmaticRoleSlug} />
                - Limit to 3 roles for job detail pages
                
                Current blocker: Job schema does not have explicit role slug field.
                Enhancement requires: Database migration to add role mapping field OR
                reliable heuristic mapping from job title/skills/categories to role slug.
            */}

            {/* Similar Jobs Section */}
            {similarJobs && similarJobs.length > 0 && (
              <section className="mt-12 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-semibold">Similar jobs</h2>
                  <p className="text-sm text-muted-foreground">
                    Found {similarJobs.length} similar job{similarJobs.length > 1 ? "s" : ""}
                  </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  {similarJobs.map((item) => {
                    // Match homepage pattern: use companies object for logo, fallback to company string
                    const company = item.companies;
                    const companyName = company?.name ?? item.company ?? "Unknown company";
                    // Use getJobLogoUrl for consistent logo priority (companies.logo_url > Google favicon)
                    const logoUrl = getJobLogoUrl(
                      { company_logo: null }, // Similar jobs don't fetch company_logo from jobs table
                      company
                    );

                    return (
                      <Link
                        key={item.id}
                        href={`/jobs/${item.slug}`}
                        className="rounded-2xl border border-border bg-card/60 p-4 hover:shadow-md hover:scale-[1.01] transition-transform space-y-1"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          <CompanyLogo
                            name={companyName}
                            logoUrl={logoUrl}
                            domain={company?.domain}
                            size="small"
                          />
                          <div>
                            <div className="text-sm font-semibold line-clamp-1">{item.title}</div>
                            <div className="text-xs text-muted-foreground line-clamp-1">
                              {companyName}
                              {item.location ? ` • ${item.location}` : ""}
                            </div>
                          </div>
                        </div>

                        {/* Employment Type Badge */}
                        {normalizeEmploymentType(item.employment_type) && (
                          <div className="mt-2 inline-flex items-center rounded-full border border-border px-2 py-0.5 text-[11px] text-muted-foreground">
                            {normalizeEmploymentType(item.employment_type)}
                          </div>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Related Categories Section */}
            {(() => {
              if (!job.categories || !Array.isArray(job.categories) || job.categories.length === 0) {
                return null;
              }

              // Filter to only show categories that have valid canonical pages (role OR skill)
              const validCategories = job.categories.filter((categorySlug: string) => {
                const normalized = categorySlug.toLowerCase().trim();
                // Check if it's a canonical role page OR a known skill page
                return isCanonicalRoleEnabled(normalized) || isKnownSkill(normalized);
              });

              if (validCategories.length === 0) {
                return null;
              }

              return (
                <section className="mt-12 space-y-4">
                  <h2 className="text-lg font-semibold">Browse more jobs in:</h2>
                  <ul className="flex flex-col gap-2">
                    {validCategories.map((categorySlug: string) => {
                      const normalized = categorySlug.toLowerCase().trim();
                      const displayName = `${humanizeCategorySlug(categorySlug)} Jobs`;

                      // Use skill path if it's a skill, otherwise use role path
                      const href = isKnownSkill(normalized)
                        ? getSkillPath(normalized)
                        : `/remote-jobs/${normalized}`;

                      return (
                        <li key={categorySlug}>
                          <Link
                            href={href}
                            className="text-blue-400 hover:text-blue-300 underline"
                          >
                            {displayName}
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              );
            })()}
          </div>

          {/* Right: Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-[96px]">
            {/* Company Card */}
            {company && (() => {
              // Get company website URL and label using centralized helper
              const companyWebsite = getCompanyWebsite(company);

              // Get logo URL with correct priority: companies.logo_url > sanitized job.company_logo > Google favicon
              const logoUrl = getJobLogoUrl(job, company);

              // Build remote company insights
              const insights = buildRemoteCompanyInsights(company, job);
              const hasInsights = !!(insights.headquarters || insights.typicalHours || insights.hiresIn || insights.teamStyle);

              return (
                <div className="rounded-2xl border border-border bg-card/80 p-6 space-y-4">
                  {/* Logo and Name */}
                  <div className="flex items-start gap-3">
                    <CompanyLogo
                      name={company.name ?? "Unknown Company"}
                      logoUrl={logoUrl}
                      domain={company.domain}
                      className="h-16 w-16 rounded-xl"
                    />
                    <div className="flex-1 min-w-0">
                      <Link
                        href={`/companies/${company.slug}`}
                        className="font-semibold hover:underline block"
                      >
                        {company.name}
                      </Link>
                      {companyWebsite && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {companyWebsite.label}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Company Description - Full (not truncated) */}
                  {company.description && (
                    <p className="text-sm text-muted-foreground whitespace-pre-line">
                      {company.description}
                    </p>
                  )}

                  {/* Industry */}
                  {company.industry && (
                    <div className="space-y-1">
                      <p className="text-xs text-muted-foreground">Industry</p>
                      <p className="text-sm font-medium">
                        {company.industry}
                      </p>
                    </div>
                  )}

                  {/* Remote Policy and Open Positions */}
                  <div className="flex flex-wrap items-center gap-3">
                    {company.remote_policy && (
                      <span className="inline-block px-3 py-1 text-xs rounded-full bg-muted text-muted-foreground uppercase tracking-wide">
                        {company.remote_policy}
                      </span>
                    )}
                    <div className="text-sm font-medium">
                      {formatOpenPositions(company.open_positions_count)}
                    </div>
                  </div>

                  {/* About this company (remote-wise) */}
                  {hasInsights && (
                    <div className="space-y-2">
                      <h3 className="text-xs font-semibold text-foreground">
                        About this company (remote-wise)
                      </h3>
                      <dl className="space-y-1 text-xs text-muted-foreground">
                        {insights.headquarters && (
                          <div className="flex gap-1">
                            <dt className="font-medium text-foreground">Headquarters:</dt>
                            <dd>{insights.headquarters}</dd>
                          </div>
                        )}
                        {insights.typicalHours && (
                          <div className="flex gap-1">
                            <dt className="font-medium text-foreground">Typical working hours:</dt>
                            <dd>{insights.typicalHours}</dd>
                          </div>
                        )}
                        {insights.hiresIn && (
                          <div className="flex gap-1">
                            <dt className="font-medium text-foreground">Hires in:</dt>
                            <dd>{insights.hiresIn}</dd>
                          </div>
                        )}
                        {insights.teamStyle && (
                          <div className="flex gap-1">
                            <dt className="font-medium text-foreground">Team style:</dt>
                            <dd>{insights.teamStyle}</dd>
                          </div>
                        )}
                      </dl>
                    </div>
                  )}

                  {/* View Company Profile Link */}
                  <div className="pt-2 border-t border-border">
                    <Link
                      href={`/companies/${company.slug}`}
                      className="text-sm font-medium text-primary hover:underline"
                    >
                      View company profile →
                    </Link>
                  </div>
                </div>
              );
            })()}

            {/* About the job Card */}
            <Card className="rounded-2xl border border-border bg-card/60 p-6 space-y-4">
              <h3 className="text-lg font-semibold">About the job</h3>
              <div className="space-y-2 text-sm">
                <MetaRow label="Posted on" value={formattedPostedAt || null} />
                {formattedApplyBefore && (
                  <MetaRow label="Apply before" value={formattedApplyBefore} />
                )}
                <MetaRow label="Job type" value={normalizeEmploymentType(job.employment_type || job.job_type) || null} />
                {job.category && (
                  <MetaRow label="Category" value={job.category} />
                )}
                <MetaRow 
                  label="Location" 
                  value={
                    job.remote_type && job.location
                      ? `${job.remote_type} • ${job.location}`
                      : job.location || job.remote_type || null
                  } 
                />
                {(() => {
                  // Use skills column as primary source, fallback to tags if skills is empty/null
                  let skillsList: string[] = [];
                  if (job.skills && Array.isArray(job.skills) && job.skills.length > 0) {
                    skillsList = job.skills;
                  } else if (job.tags && Array.isArray(job.tags) && job.tags.length > 0) {
                    skillsList = job.tags;
                  }
                  
                  // Limit to 10 skills max
                  const displaySkills = skillsList.slice(0, 10);
                  
                  return displaySkills.length > 0 ? (
                    <div className="flex flex-col gap-2 pt-2">
                      <span className="text-muted-foreground text-sm">Skills</span>
                      <div className="flex flex-wrap gap-2">
                        {displaySkills.map((skill: string, idx: number) => {
                          const skillSlug = getSlugForSkillLabel(skill);
                          const hasCanonicalPage = isKnownSkill(skillSlug);

                          if (hasCanonicalPage) {
                            return (
                              <Tooltip key={idx} side="top">
                                <TooltipTrigger asChild>
                                  <Link
                                    href={getSkillPath(skillSlug)}
                                    className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/80 hover:underline cursor-pointer"
                                  >
                                    {skill}
                                  </Link>
                                </TooltipTrigger>
                                <TooltipContent>{`Browse ${skill} jobs`}</TooltipContent>
                              </Tooltip>
                            );
                          }

                          return (
                            <span
                              key={idx}
                              className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                            >
                              {skill}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  ) : null;
                })()}
              </div>
              
              {/* Share this job */}
              <div className="pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground mb-3">Share this job</p>
                <ShareJobButtons url={jobUrl} title={shareText} />
              </div>
            </Card>

            {/* Newsletter Card */}
            <NewsletterCard />
          </aside>
        </div>
      </div>
      
      {/* JSON-LD Schema */}
      {jobPostingSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(jobPostingSchema),
          }}
        />
      )}
    </main>
  );
}

