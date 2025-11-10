import { createClient } from '@supabase/supabase-js';
import type { Metadata } from 'next';
import Link from 'next/link';
import { format } from 'date-fns';
import { CompanyLogo } from '../../components/company-logo';
import { buildMetaDescription } from '@/lib/seo';
import { getSiteUrl } from '@/lib/site';
import CompanyAnalytics from './client';

interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  website_url: string | null;
  careers_url: string | null;
  logo_url: string | null;
  description: string | null;
  remote_policy: string | null;
  industry: string | null;
  headquarters: string | null;
  team_size: string | null;
  founded_year: number | null;
  linkedin_url: string | null;
  culture: string | null;
  company_values: string | null;
  benefits: string | null;
  open_positions_count: number | null;
  created_at: string;
}

interface Job {
  id: string;
  title: string;
  location: string;
  slug: string | null;
  posted_at: string | null;
  source_posted_at: string | null;
  created_at: string | null;
}

async function getCompanyBySlug(slug: string): Promise<Company | null> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not set');
    return null;
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    
    const { data, error } = await supabase
      .from('companies')
      .select(`
        id,
        name,
        slug,
        domain,
        logo_url,
        description,
        website_url,
        careers_url,
        remote_policy,
        industry,
        headquarters,
        team_size,
        founded_year,
        linkedin_url,
        culture,
        company_values,
        benefits,
        open_positions_count,
        created_at
      `)
      .eq('slug', slug)
      .maybeSingle();

    if (error) {
      console.error('Error fetching company:', error);
      return null;
    }

    return data;
  } catch (error) {
    console.error('Error fetching company:', error);
    return null;
  }
}

async function getJobsByCompanyId(companyId: string, companySlug: string): Promise<Job[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not set');
    return [];
  }

  try {
    const supabase = createClient(supabaseUrl, supabaseAnonKey);
    
    // Query jobs by company_id (includes WWR jobs) OR company_slug (for backward compatibility)
    // This ensures all jobs show up regardless of how they're linked
    const { data, error } = await supabase
      .from('jobs')
      .select('id, title, location, slug, posted_at, source_posted_at, created_at')
      .or(`company_id.eq.${companyId},company_slug.eq.${companySlug}`)
      .order('posted_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('Error fetching jobs:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching jobs:', error);
    return [];
  }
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

function formatJobDate(input?: string | null): string | null {
  if (!input) return null;
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return null;
  return format(d, "MMM d, yyyy"); // e.g. Nov 9, 2025
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://workanywhere.pro";
  const canonicalUrl = `${baseUrl}/companies/${slug}`;

  try {
    const company = await getCompanyBySlug(slug);

    if (!company) {
      return {
        title: "Company not found – WorkAnywhere.pro",
        description: "The company you're looking for may not exist or has been removed.",
        alternates: {
          canonical: canonicalUrl,
        },
        openGraph: {
          title: "Company not found – WorkAnywhere.pro",
          description: "The company you're looking for may not exist or has been removed.",
          url: canonicalUrl,
        },
        twitter: {
          card: "summary_large_image",
          title: "Company not found – WorkAnywhere.pro",
          description: "The company you're looking for may not exist or has been removed.",
        },
      };
    }

    // Noindex for Unknown Company placeholder
    if (company.slug === "unknown-company" || company.name === "Unknown Company") {
      return {
        title: "Unknown company | WorkAnywhere.pro",
        description: "Placeholder company used for jobs without a specific employer.",
        robots: {
          index: false,
          follow: false,
        },
        alternates: {
          canonical: canonicalUrl,
        },
        openGraph: {
          title: "Unknown company | WorkAnywhere.pro",
          description: "Placeholder company used for jobs without a specific employer.",
          url: canonicalUrl,
        },
        twitter: {
          card: "summary",
          title: "Unknown company | WorkAnywhere.pro",
          description: "Placeholder company used for jobs without a specific employer.",
        },
      };
    }

    const title = `Remote jobs at ${company.name} | WorkAnywhere.pro`;
    
    // Build description: use company.description cleaned/truncated, or fallback
    const descSource =
      company.description ||
      `${company.name} offers remote work opportunities${company.industry ? ` in ${company.industry}` : ""}.`;
    
    const description = buildMetaDescription(descSource, descSource);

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
        type: "website",
        siteName: "WorkAnywhere.pro",
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
      },
    };
  } catch (error) {
    console.error("Error generating metadata:", error);
    return {
      title: "Company not found – WorkAnywhere.pro",
      description: "The company you're looking for may not exist or has been removed.",
      alternates: {
        canonical: canonicalUrl,
      },
      openGraph: {
        title: "Company not found – WorkAnywhere.pro",
        description: "The company you're looking for may not exist or has been removed.",
        url: canonicalUrl,
      },
      twitter: {
        card: "summary",
        title: "Company not found – WorkAnywhere.pro",
        description: "The company you're looking for may not exist or has been removed.",
      },
    };
  }
}

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const company = await getCompanyBySlug(slug);

  if (!company) {
    return (
      <main className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <div className="max-w-md px-4 text-center">
          <h1 className="text-2xl font-semibold mb-2">Company not found</h1>
          <p className="text-muted-foreground text-sm">
            The company you're looking for may not exist or has been removed.
          </p>
          <div className="mt-6 flex gap-4 justify-center">
            <Link
              href="/companies"
              className="text-xs text-primary hover:text-primary/80"
            >
              ← Back to companies
            </Link>
            <Link
              href="/"
              className="text-xs text-primary hover:text-primary/80"
            >
              ← Back to jobs
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const jobs = await getJobsByCompanyId(company.id, company.slug);

  // Compute company URL and display domain (same logic as job sidebar)
  const companyUrl =
    company.website_url ||
    (company.domain ? `https://${company.domain}` : null);

  const displayDomain =
    company.domain ||
    (company.website_url
      ? company.website_url.replace(/^https?:\/\//, "").replace(/\/$/, "")
      : null);

  // Build Organization JSON-LD structured data
  const buildOrganizationSchema = () => {
    const baseUrl = getSiteUrl();
    const orgUrl = company.website_url || (company.domain ? `https://${company.domain}` : `${baseUrl}/companies/${company.slug}`);
    
    // Build sameAs array from available social URLs
    const sameAs: string[] = [];
    if (company.linkedin_url) {
      sameAs.push(company.linkedin_url);
    }
    // Add other social URLs if available in the future
    
    const schema: Record<string, unknown> = {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: company.name,
      url: orgUrl,
    };

    // Add optional fields only if they exist
    if (company.logo_url) {
      schema.logo = company.logo_url;
    }

    if (company.description) {
      schema.description = company.description;
    }

    if (company.founded_year) {
      schema.foundingDate = company.founded_year.toString();
    }

    if (company.team_size) {
      schema.numberOfEmployees = company.team_size;
    }

    // Address - use headquarters if available, otherwise use Remote/Global fallback
    if (company.headquarters) {
      schema.address = {
        "@type": "PostalAddress",
        addressLocality: company.headquarters,
        addressCountry: "Global",
      };
    } else {
      schema.address = {
        "@type": "PostalAddress",
        addressLocality: "Remote",
        addressCountry: "Global",
      };
    }

    // Add sameAs if we have social URLs
    if (sameAs.length > 0) {
      schema.sameAs = sameAs;
    }

    // Optional: Add department if there are open positions
    if (company.open_positions_count && company.open_positions_count > 0) {
      schema.department = {
        "@type": "Organization",
        name: "Remote Jobs Department",
        numberOfEmployees: company.open_positions_count,
      };
    }

    return schema;
  };

  const orgSchema = buildOrganizationSchema();

  return (
    <>
      <CompanyAnalytics companySlug={company.slug} openPositions={company.open_positions_count ?? undefined} />
      {/* JSON-LD Organization Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(orgSchema, null, 2),
        }}
      />
      <main className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Back Navigation */}
        <div className="mb-6">
          <Link
            href="/companies"
            className="text-xs text-muted-foreground hover:text-foreground"
          >
            ← Back to companies
          </Link>
        </div>

        {/* Company Header */}
        <header className="mb-8">
          <div className="flex items-start gap-4 mb-6">
            {/* Company Logo */}
            <CompanyLogo name={company.name} domain={company.domain} logoUrl={company.logo_url} size="large" />

            {/* Company Info */}
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {company.name}
              </h1>
              
              <div className="flex flex-wrap items-center gap-3 mb-3">
                {company.remote_policy && (
                  <span className="inline-block px-3 py-1 text-xs rounded-full bg-muted text-muted-foreground uppercase tracking-wide">
                    {company.remote_policy}
                  </span>
                )}
                <div className="text-sm font-medium">
                  {formatOpenPositions(company.open_positions_count)}
                </div>
              </div>

              {/* Website Links */}
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                {companyUrl && (
                  <a
                    href={companyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    {displayDomain ?? "Visit website"}
                  </a>
                )}
                {company.careers_url && (
                  <a
                    href={company.careers_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    Careers
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Meta Grid */}
          <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
            <div className="p-3 rounded-lg bg-card border border-border">
              <p className="text-xs text-muted-foreground mb-1">Industry</p>
              <p className="text-sm text-card-foreground">
                {displayOrDash(company.industry)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-card border border-border">
              <p className="text-xs text-muted-foreground mb-1">Headquarters</p>
              <p className="text-sm text-card-foreground">
                {displayOrDash(company.headquarters)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-card border border-border">
              <p className="text-xs text-muted-foreground mb-1">Team Size</p>
              <p className="text-sm text-card-foreground">
                {displayOrDash(company.team_size)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-card border border-border">
              <p className="text-xs text-muted-foreground mb-1">Founded</p>
              <p className="text-sm text-card-foreground">
                {displayOrDash(company.founded_year)}
              </p>
            </div>
            <div className="p-3 rounded-lg bg-card border border-border">
              <p className="text-xs text-muted-foreground mb-1">Remote</p>
              <p className="text-sm text-card-foreground">
                {displayOrDash(company.remote_policy)}
              </p>
            </div>
          </div>
        </header>

        {/* Company Description */}
        <section className="mt-6 pt-6 border-t border-border">
          <h2 className="text-lg font-semibold text-foreground mb-2">
            About {company.name}
          </h2>
          <p className="text-sm text-muted-foreground whitespace-pre-line">
            {company.description || "No description available yet."}
          </p>
        </section>

        {/* Company Culture */}
        {company.culture && (
          <section className="mt-6 pt-6 border-t border-border">
            <h2 className="text-lg font-semibold text-foreground mb-2">Company Culture</h2>
            <p className="text-sm text-muted-foreground whitespace-pre-line">
              {displayOrDash(company.culture)}
            </p>
          </section>
        )}

        {/* Our Values */}
        {company.company_values && (
          <section className="mt-6 pt-6 border-t border-border">
            <h2 className="text-lg font-semibold text-foreground mb-2">Our Values</h2>
            <p className="text-sm text-muted-foreground whitespace-pre-line">
              {displayOrDash(company.company_values)}
            </p>
          </section>
        )}

        {/* Benefits & Perks */}
        {company.benefits && (
          <section className="mt-6 pt-6 border-t border-border">
            <h2 className="text-lg font-semibold text-foreground mb-2">Benefits & Perks</h2>
            <p className="text-sm text-muted-foreground whitespace-pre-line">
              {displayOrDash(company.benefits)}
            </p>
          </section>
        )}

        {/* Jobs Section */}
        <section className="mt-8 pt-8 border-t border-border">
          <h2 className="text-lg font-semibold text-foreground mb-4">
            Open Positions ({jobs.length})
          </h2>

          {jobs && jobs.length > 0 ? (
            <div className="space-y-3">
              {jobs.map((job) => (
                <div
                  key={job.id}
                  className="p-4 rounded-lg bg-card border border-border hover:border-primary/50 transition-colors"
                >
                  {job.slug ? (
                    <Link href={`/jobs/${job.slug}`}>
                      <h3 className="text-base font-semibold text-card-foreground mb-1 hover:text-primary transition-colors">
                        {job.title}
                      </h3>
                    </Link>
                  ) : (
                    <h3 className="text-base font-semibold text-card-foreground mb-1">
                      {job.title}
                    </h3>
                  )}
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>{job.location || 'Anywhere'}</span>
                    {(() => {
                      const displayDate =
                        formatJobDate(job.source_posted_at) ??
                        formatJobDate(job.posted_at) ??
                        formatJobDate(job.created_at);
                      return displayDate ? (
                        <>
                          <span>•</span>
                          <span>{displayDate}</span>
                        </>
                      ) : null;
                    })()}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-muted-foreground italic">
              No open positions currently listed for this company.
            </p>
          )}
        </section>
      </div>
      </main>
    </>
  );
}

