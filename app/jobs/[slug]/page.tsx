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
import { Tooltip } from "../../components/ui/tooltip";
import { buildMetaDescription, buildJobPostingSchema } from "@/lib/seo";
import { getCompanyLogoUrl } from "@/lib/company-utils";
import { normalizeEmploymentType, formatJobDate } from "@/lib/formatters";
import { stripHtml } from "@/lib/html";
import { differenceInDays } from "date-fns";
import { getSlugForSkillLabel } from "@/lib/remoteJobsConfig";
import { getSiteUrl } from "@/lib/site";
import JobAnalytics from "./client";
import { ApplyButton } from "@/components/job-apply-button";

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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const baseUrl = getSiteUrl();
  const canonicalUrl = `${baseUrl}/jobs/${slug}`;

  try {
    const supabase = createServerClient();
    const { data: job, error } = await supabase
      .from("jobs")
      .select("id, slug, title, location, job_summary, company_id, company_slug")
      .eq("slug", slug)
      .maybeSingle();

    if (error || !job) {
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
          images: [
            {
              url: `${baseUrl}/og-image.png`,
              width: 1200,
              height: 630,
              alt: "WorkAnywhere.pro",
            },
          ],
        },
        twitter: {
          card: "summary_large_image",
          title: "Job not found – WorkAnywhere.pro",
          description: "The job you're looking for may have expired or been removed.",
        },
      };
    }

    // Fetch company name, logo, and domain
    let companyName = "Remote company";
    let companyLogoUrl: string | null = null;
    let companyDomain: string | null = null;
    if (job.company_id) {
      const { data: companyData } = await supabase
        .from("companies")
        .select("name, slug, logo_url, domain")
        .eq("id", job.company_id)
        .maybeSingle();
      if (companyData?.name) {
        companyName = companyData.name;
        companyLogoUrl = companyData.logo_url || null;
        companyDomain = companyData.domain || null;
      }
    } else if (job.company_slug) {
      const { data: companyData } = await supabase
        .from("companies")
        .select("name, slug, logo_url, domain")
        .eq("slug", job.company_slug)
        .maybeSingle();
      if (companyData?.name) {
        companyName = companyData.name;
        companyLogoUrl = companyData.logo_url || null;
        companyDomain = companyData.domain || null;
      }
    }

    const location = job.location || "Remote";
    
    // Build title using helper function for length-safe titles
    const title = buildJobTitle(job.title, companyName !== "Remote company" ? companyName : null, location !== "Remote" ? location : null);
    
    // Build description: prefer cleaned/truncated job_summary, fallback to default
    const fallback = `View remote job ${job.title} at ${companyName} on WorkAnywhere.pro.`;
    const description = buildMetaDescription(job.job_summary, fallback);

    // Build OG image URL: use dynamic OG endpoint if company logo is available, otherwise fallback to static image
    // Use getCompanyLogoUrl utility to handle logo URL resolution (logo_url > Logo.dev > null)
    const resolvedLogoUrl = getCompanyLogoUrl({
      logo_url: companyLogoUrl,
      domain: companyDomain,
    });

    let ogImageUrl: string;
    if (resolvedLogoUrl) {
      // Build dynamic OG image URL with query parameters
      const params = new URLSearchParams({
        title: job.title,
        company: companyName !== "Remote company" ? companyName : "WorkAnywhere.pro",
        logo: resolvedLogoUrl,
      });
      ogImageUrl = `${baseUrl}/api/og/job?${params.toString()}`;
    } else {
      // Fallback to static OG image when no logo is available
      ogImageUrl = `${baseUrl}/og-image.png`;
    }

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
        images: [
          {
            url: ogImageUrl,
            width: 1200,
            height: 630,
            alt: `${job.title} at ${companyName}`,
          },
        ],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [ogImageUrl],
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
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
        images: [
          {
            url: `${baseUrl}/og-image.png`,
            width: 1200,
            height: 630,
            alt: "WorkAnywhere.pro",
          },
        ],
      },
      twitter: {
        card: "summary",
        title: "Job not found – WorkAnywhere.pro",
        description: "The job you're looking for may have expired or been removed.",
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

  const { data, error } = await supabase
    .from("jobs")
    .select("*, company_id, company_slug, job_summary, job_perks, skills, description_html, source_posted_at")
    .eq("slug", slug)
    .maybeSingle();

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

  // Fetch company if company_id or company_slug exists
  let company = null;
  if (job.company_id) {
    const { data: companyData } = await supabase
      .from("companies")
      .select("id, name, slug, domain, description, remote_policy, industry, team_size, headquarters, website_url, logo_url, open_positions_count, culture, benefits, company_values")
      .eq("id", job.company_id)
      .maybeSingle();
    
    company = companyData;
  } else if (job.company_slug) {
    const { data: companyData, error: companyError } = await supabase
      .from("companies")
      .select("id, name, slug, domain, description, remote_policy, industry, team_size, headquarters, website_url, logo_url, open_positions_count, culture, benefits, company_values")
      .eq("slug", job.company_slug)
      .maybeSingle();
    
    if (!companyError) {
      company = companyData;
    }
  }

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
      let companiesById: Record<string, { id: string; name: string; slug: string | null; domain: string | null }> = {};

      if (companyIds.length > 0) {
        const { data: companies } = await supabase
          .from("companies")
          .select("id, name, slug, domain")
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
        .select("id, name, slug, domain");

      // Build name-based lookup map with normalized company names (like homepage)
      function normalizeCompanyName(name: string): string {
        return name
          .toLowerCase()
          .replace(/\s+(inc|llc|ltd|limited|co|corporation|corp)\.?$/gi, '')
          .trim();
      }

      const companiesByName: Record<string, { id: string; name: string; slug: string | null; domain: string | null }> = {};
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
        let matchedCompany: { id: string; name: string; slug: string | null; domain: string | null } | null = null;
        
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
  const companyLogoUrl = company
    ? getCompanyLogoUrl({
        logo_url: company.logo_url ?? null,
        domain: company.domain ?? null,
      })
    : null;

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

  return (
    <main className="min-h-screen bg-background text-foreground">
      <JobAnalytics jobSlug={job.slug} companySlug={job.company_slug || company?.slug} source={job.source} />
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Link
          href="/"
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          ← Back to jobs
        </Link>

        {/* Job Title + Meta */}
        <div className="space-y-4">
          <div className="flex items-start gap-3 flex-wrap">
            <h1 className="text-3xl md:text-4xl font-bold text-foreground">
              {job.title}
            </h1>
            {job.is_ats && (
              <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-400">
                <ShieldCheck className="h-3 w-3" />
                This listing is synced directly from the company ATS.
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {job.remote_type && (
              <Badge variant="success">{job.remote_type}</Badge>
            )}
            {normalizeEmploymentType(job.employment_type) && (
              <Badge variant="outline">{normalizeEmploymentType(job.employment_type)}</Badge>
            )}
            {job.location && (
              <Badge variant="outline">{job.location}</Badge>
            )}
            {job.salary && (
              <Badge variant="info">{job.salary}</Badge>
            )}
          </div>
        </div>

        {/* 2-column layout: main content + sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,2fr)_minmax(320px,1fr)] gap-8 items-start">
          {/* Left: Main Content */}
          <div className="space-y-8">
            {/* Role Summary */}
            {job.job_summary && (
              <section className="space-y-2">
                <h2 className="text-xl font-semibold">Role Summary</h2>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  {job.job_summary}
                </p>
              </section>
            )}

            {/* Benefits & Culture */}
            {job.job_perks && (
              <section className="space-y-2">
                <h2 className="text-xl font-semibold">Benefits &amp; Culture</h2>
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed">
                  {job.job_perks}
                </p>
              </section>
            )}

            {/* Full Job Description */}
            {(() => {
              const rawHtml = job.description_html;
              const plainText = job.description || (rawHtml ? stripHtml(rawHtml) : "");

              return (
                <>
                  {/* Warning banner for old jobs */}
                  {ageDays !== null && ageDays > 90 && (
                    <div className="mb-4 rounded-xl border border-amber-500/40 bg-amber-500/5 px-4 py-3 text-xs text-amber-200 md:text-sm">
                      ⚠️ This job was posted over {Math.floor(ageDays / 30)} months ago and may no longer be open.
                      We recommend checking the company&apos;s site for the latest status.
                    </div>
                  )}

                  {rawHtml ? (
                    <section className="space-y-4">
                      <h2 className="text-xl font-semibold">Full Job Description</h2>
                      <article className="prose prose-invert max-w-none text-sm md:text-base">
                        <div
                          className="prose-sm prose-invert max-w-none text-muted-foreground leading-relaxed"
                          dangerouslySetInnerHTML={{ __html: rawHtml }}
                        />
                      </article>
                    </section>
                  ) : plainText ? (
                    <section className="space-y-4">
                      <h2 className="text-xl font-semibold">Full Job Description</h2>
                      <article className="prose prose-invert max-w-none text-sm md:text-base">
                        <div className="whitespace-pre-line text-muted-foreground leading-relaxed">
                          {plainText}
                        </div>
                      </article>
                    </section>
                  ) : null}
                </>
              );
            })()}

            {/* Apply Button */}
            {job.apply_url && (
              <div className="mt-8">
                <ApplyButton
                  jobSlug={job.slug}
                  className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 h-10 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring w-full md:w-auto"
                >
                  Apply on original site
                </ApplyButton>
              </div>
            )}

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
                    const domain = company?.domain ?? null;
                    const logoToken = process.env.NEXT_PUBLIC_LOGODEV_TOKEN;

                    return (
                      <Link
                        key={item.id}
                        href={`/jobs/${item.slug}`}
                        className="rounded-2xl border border-border bg-card/60 p-4 hover:shadow-md hover:scale-[1.01] transition-transform space-y-1"
                      >
                        <div className="flex items-center gap-3 mb-2">
                          {domain && logoToken ? (
                            <img
                              src={`https://img.logo.dev/${domain}?token=${logoToken}`}
                              alt={companyName}
                              className="w-8 h-8 rounded-lg object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="w-8 h-8 rounded-lg bg-slate-700 flex items-center justify-center text-xs font-semibold">
                              {companyName.charAt(0).toUpperCase()}
                            </div>
                          )}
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
          </div>

          {/* Right: Sidebar */}
          <aside className="space-y-4 lg:sticky lg:top-[96px]">
            {/* Company Card */}
            {company && (() => {
              const companyUrl = company.website_url || (company.domain ? `https://${company.domain}` : null);
              const shortDescription = getShortDescription(company);
              
              return (
                <Card className="rounded-2xl border border-border bg-card/60 p-6 space-y-3">
                  <div className="flex items-center gap-3">
                    <CompanyLogo name={company.name} domain={company.domain} logoUrl={company.logo_url} size="small" />
                    <Link href={`/companies/${company.slug}`}>
                      <h3 className="text-lg font-semibold text-foreground hover:underline">
                        {company.name}
                      </h3>
                    </Link>
                  </div>
                  {shortDescription && (
                    <p className="text-sm text-muted-foreground whitespace-pre-line">
                      {shortDescription}
                    </p>
                  )}
                  <div className="space-y-2 text-xs">
                    {company.industry && (
                      <div className="flex justify-between items-start gap-4">
                        <span className="text-muted-foreground">Industry</span>
                        <span className="text-right font-medium">{displayOrDash(company.industry)}</span>
                      </div>
                    )}
                    {company.remote_policy && (
                      <div className="flex justify-between items-start gap-4">
                        <span className="text-muted-foreground">Remote Policy</span>
                        <span className="text-right font-medium">{displayOrDash(company.remote_policy)}</span>
                      </div>
                    )}
                    {company.open_positions_count !== null && company.open_positions_count !== undefined && (
                      <div className="flex justify-between items-start gap-4">
                        <span className="text-muted-foreground">Open Positions</span>
                        <span className="text-right font-medium">{formatOpenPositions(company.open_positions_count)}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-3 space-y-1 text-xs">
                    {companyUrl && (
                      <a
                        href={companyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline block"
                      >
                        Visit website
                      </a>
                    )}
                    <Link
                      href={`/companies/${company.slug}`}
                      className="text-primary hover:underline block"
                    >
                      View company profile →
                    </Link>
                  </div>
                </Card>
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
                          return (
                            <Tooltip key={idx} content={`Browse ${skill} jobs`} side="top">
                              <Link
                                href={`/remote-jobs/${skillSlug}`}
                                className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-foreground hover:bg-muted/80 hover:underline cursor-pointer"
                              >
                                {skill}
                              </Link>
                            </Tooltip>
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

