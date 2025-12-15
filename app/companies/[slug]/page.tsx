import { createClient } from '@supabase/supabase-js';
import type { Metadata } from 'next';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';
import { CompanyLogo } from '../../components/company-logo';
import { buildMetaDescription, buildCompanyJsonLd } from '@/lib/seo';
import { getSiteUrl } from '@/lib/site';
import { formatJobDate } from '@/lib/formatters';
import { decodeHtmlEntities } from '@/lib/utils/html';
import {
  getCompanyWithInsights,
  type CompanyInsights,
} from '@/lib/companies/getCompanyWithInsights';
import { getCompanyJobCount } from '@/lib/companies/getCompanyJobCount';
import { getCompanyWebsite } from '@/lib/companies/domain-utils';
import CompanyAnalytics from './client';
import {
  PeopleAlsoViewedCompanies,
  type PeopleAlsoViewedCompany,
} from '@/components/companies/people-also-viewed';
import { CompanyTechStackSection } from '@/components/companies/CompanyTechStackSection';
import { Tooltip, TooltipTrigger, TooltipContent } from '../../components/ui/tooltip';
import { getSlugForSkillLabel } from '@/lib/remoteJobsConfig';
import { Breadcrumbs } from '@/lib/seo/breadcrumbs';
import { getCanonical } from '@/lib/seo/canonical';
import { getSkillPath, isKnownSkill } from '@/lib/programmatic/data/skill-map';
import { buildMetadata } from '@/lib/seo/metadata';

interface Job {
  id: string;
  title: string;
  location: string;
  slug: string | null;
  posted_at: string | null;
  source_posted_at: string | null;
  created_at: string | null;
}

interface RelatedCompany {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  logo_url: string | null;
  description: string | null;
  tagline: string | null;
  open_positions_count: number | null;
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

async function getRelatedCompaniesByIndustry(
  industry: string,
  currentCompanyId: string
): Promise<RelatedCompany[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not set');
    return [];
  }

  if (!industry || industry.trim() === '') {
    return [];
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
        tagline,
        open_positions_count
      `)
      .eq('industry', industry)
      .neq('id', currentCompanyId)
      .gt('open_positions_count', 0)
      .order('open_positions_count', { ascending: false })
      .order('name', { ascending: true })
      .limit(6);

    if (error) {
      console.error('Error fetching related companies:', error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error('Error fetching related companies:', error);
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

// KISS: normalize location for display (fix ATS "state dump" like Datadog)
function normalizeLocationLabel(raw: string | null | undefined): string {
  if (!raw) return "Anywhere";

  const s = raw.replace(/\s+/g, " ").trim();
  if (!s) return "Anywhere";

  const parts = s
    .split(/;|\||•|\n/)
    .map((x) => x.trim())
    .filter(Boolean);

  if (parts.length === 0) return "Anywhere";

  const lower = parts.join(" | ").toLowerCase();
  const hasRemoteToken =
    lower.includes("remote") || lower.includes("work from home") || lower.includes("anywhere");

  const usStateNames = new Set([
    "Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia",
    "Hawaii","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland",
    "Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey",
    "New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina",
    "South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming",
    "District of Columbia"
  ]);

  const isUSStateLine = (p: string) => {
    const first = (p.split(",")[0] || "").trim();
    return usStateNames.has(first);
  };

  const mentionsUSA = (p: string) => {
    const t = p.toLowerCase();
    return t.includes("usa") || t.includes("united states") || t.includes("u.s.");
  };

  const usLikeCount = parts.filter((p) => isUSStateLine(p) || mentionsUSA(p)).length;

  if (parts.length >= 6 && usLikeCount >= 4) return "Remote (US)";

  if (hasRemoteToken) {
    if (usLikeCount >= 2) return "Remote (US)";
    return "Remote";
  }

  const uniq = Array.from(new Set(parts));
  if (uniq.length <= 2) return uniq.join(" · ");
  return `${uniq.slice(0, 2).join(" · ")} · +${uniq.length - 2}`;
}

// Helper functions for insights mapping
function getRemoteLevelLabel(level: CompanyInsights['remoteLevel']): string | null {
  const map: Record<CompanyInsights['remoteLevel'], string> = {
    remote_first: 'Remote-first',
    remote_friendly: 'Remote-friendly',
    hybrid: 'Hybrid',
    office_first: 'Office-first',
    unknown: '',
  };
  const label = map[level];
  return label || null;
}

function getRemoteLevelColorClass(level: CompanyInsights['remoteLevel']): string {
  const map: Record<CompanyInsights['remoteLevel'], string> = {
    remote_first: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30',
    remote_friendly: 'bg-sky-500/10 text-sky-300 border-sky-500/30',
    hybrid: 'bg-amber-500/10 text-amber-300 border-amber-500/30',
    office_first: 'bg-slate-500/10 text-slate-300 border-slate-500/30',
    unknown: 'bg-muted/60 text-muted-foreground border-border',
  };
  return map[level] || map.unknown;
}

const REGION_LABELS: Record<string, string> = {
  global: "Global",
  apac: "APAC",
  north_america: "North America",
  europe: "Europe",
  latin_america: "Latin America",
  africa: "Africa",
  middle_east: "Middle East",
};

function joinWithAnd(labels: string[]): string {
  if (labels.length === 0) return "";
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;
  return `${labels.slice(0, -1).join(", ")}, & ${labels[labels.length - 1]}`;
}

function formatHiringRegions(regions?: string[]): string {
  if (!regions || regions.length === 0) return "";
  const labels = regions
    .map((r) => REGION_LABELS[r] ?? r)
    .filter((v, i, arr) => arr.indexOf(v) === i);
  return joinWithAnd(labels);
}

function getHiringStatusLabel(status: CompanyInsights['hiringStatus']): string | null {
  const map: Record<CompanyInsights['hiringStatus'], string> = {
    active: 'Actively hiring',
    steady: 'Hiring steadily',
    quiet: 'Quiet right now',
    paused: 'Not currently hiring',
    unknown: '',
  };
  const label = map[status];
  return label || null;
}

function getHiringStatusColorClass(status: CompanyInsights['hiringStatus']): string {
  const map: Record<CompanyInsights['hiringStatus'], string> = {
    active: 'text-emerald-400',
    steady: 'text-emerald-300',
    quiet: 'text-amber-300',
    paused: 'text-red-300',
    unknown: 'text-muted-foreground',
  };
  return map[status] || map.unknown;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const baseUrl = getSiteUrl();
  const canonicalUrl = `${baseUrl}/companies/${slug}`;

  try {
    const result = await getCompanyWithInsights(slug);
    const company = result?.company ?? null;

    if (!company) {
      return buildMetadata("company", {
        title: "Company not found – WorkAnywhere.pro",
        description: "The company you're looking for may not exist or has been removed.",
        pathname: `/companies/${slug}`,
      });
    }

    // Noindex for Unknown Company placeholder
    if (company.slug === "unknown-company" || company.name === "Unknown Company") {
      const metadata = buildMetadata("company", {
        title: "Unknown company | WorkAnywhere.pro",
        description: "Placeholder company used for jobs without a specific employer.",
        pathname: `/companies/${slug}`,
      });
      return {
        ...metadata,
        robots: {
          index: false,
          follow: false,
        },
      };
    }

    const decodedName = decodeHtmlEntities(company.name);
    const title = `Remote jobs at ${decodedName} | WorkAnywhere.pro`;

    // Build description: use company.description cleaned/truncated, or fallback
    const descSource =
      company.description ||
      `${decodedName} offers remote work opportunities${company.industry ? ` in ${company.industry}` : ""}.`;
    
    const description = buildMetaDescription(descSource, descSource);

    return buildMetadata("company", {
      title,
      description,
      pathname: `/companies/${slug}`,
      companyName: decodedName,
      companyLogo: company.logo_url,
    });
  } catch (error) {
    console.error("Error generating metadata:", error);
    return buildMetadata("company", {
      title: "Company not found – WorkAnywhere.pro",
      description: "The company you're looking for may not exist or has been removed.",
      pathname: `/companies/${slug}`,
    });
  }
}

export default async function CompanyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // Block "unknown-company" from being accessible as a real company page
  // This is an internal fallback for jobs without company info and should not be exposed to users
  if (slug === 'unknown-company') {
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

  const result = await getCompanyWithInsights(slug);

  if (!result) {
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

  const { company, insights } = result;
  const jobs = await getJobsByCompanyId(company.id, company.slug);
  const relatedCompanies = company.industry
    ? await getRelatedCompaniesByIndustry(company.industry, company.id)
    : [];

  // Get real-time job count using COUNT(*) query
  // Fallback to insights if query fails
  const realJobCount = await getCompanyJobCount(
    company.id,
    insights?.totalOpenPositions ?? company.open_positions_count ?? undefined
  );

  // Decode HTML entities in company name (e.g., "&amp;" → "&")
  const decodedCompanyName = decodeHtmlEntities(company.name);

  // Get company website URL and label using centralized helper
  const companyWebsite = getCompanyWebsite(company);

  // Build enhanced Organization JSON-LD structured data with insights
  const jsonLd = buildCompanyJsonLd({
    company: {
      id: company.id,
      name: decodedCompanyName,
      slug: company.slug,
      domain: company.domain ?? null,
      website_url: company.website_url ?? null,
      careers_url: company.careers_url ?? null,
      logo_url: company.logo_url ?? null,
      description: company.description ?? null,
      tagline: company.tagline ?? null,
      founded_year: company.founded_year ?? null,
      headquarters: company.headquarters ?? null,
      team_size: company.team_size ?? null,
      linkedin_url: company.linkedin_url ?? null,
    },
    insights: insights
      ? {
          remoteLevel: insights.remoteLevel,
          hiringRegions: insights.hiringRegions,
          hiringStatus: insights.hiringStatus,
          totalOpenPositions: insights.totalOpenPositions,
        }
      : null,
  });

  return (
    <>
      <CompanyAnalytics companySlug={company.slug} openPositions={realJobCount} />
      {/* JSON-LD Organization Schema with Remote Hiring Insights */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd),
        }}
      />
      <main className="min-h-screen bg-background text-foreground">
      <div className="max-w-4xl mx-auto px-4 py-10">
        {/* Breadcrumbs */}
        <Breadcrumbs
          segments={[
            { label: "Home", href: "/" },
            { label: "Companies", href: "/companies" },
            { label: decodedCompanyName, href: `/companies/${company.slug}` },
          ]}
        />

        {/* Company Header */}
        <header className="mb-8">
          <div className="flex items-start gap-4 mb-6">
            {/* Company Logo */}
            <CompanyLogo name={decodedCompanyName} logoUrl={company.logo_url} size="large" />

            {/* Company Info */}
            <div className="flex-1">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {decodedCompanyName}
              </h1>
              
              {company.tagline && (
                <p className="text-sm text-muted-foreground mb-3">{company.tagline}</p>
              )}

              {/* Header Badges */}
              {insights && (
                <div className="mt-3 flex flex-wrap gap-2 text-xs mb-3">
                  {insights.remoteLevel !== 'unknown' && getRemoteLevelLabel(insights.remoteLevel) && (
                    <span className="inline-flex items-center rounded-full px-3 py-1 border bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700">
                      {getRemoteLevelLabel(insights.remoteLevel)}
                    </span>
                  )}
                  {formatHiringRegions(insights.hiringRegions) && (
                    <span className="inline-flex items-center rounded-full px-3 py-1 border bg-zinc-100 text-zinc-800 border-zinc-300 dark:bg-muted/60 dark:text-muted-foreground dark:border-border">
                      Hiring in {formatHiringRegions(insights.hiringRegions)}
                    </span>
                  )}
                  {insights.hiringStatus !== 'unknown' && getHiringStatusLabel(insights.hiringStatus) && (
                    <span className="inline-flex items-center rounded-full px-3 py-1 border bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-900/40 dark:text-emerald-100 dark:border-emerald-700">
                      {getHiringStatusLabel(insights.hiringStatus)}
                    </span>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 mb-3">
                {company.remote_policy && (
                  <span className="inline-block px-3 py-1 text-xs rounded-full bg-muted text-muted-foreground uppercase tracking-wide">
                    {company.remote_policy}
                  </span>
                )}
                <div className="text-sm font-medium">
                  {formatOpenPositions(realJobCount)}
                </div>
              </div>

              {/* Website Links */}
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                {companyWebsite ? (
                  <a
                    href={companyWebsite.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    {companyWebsite.label}
                  </a>
                ) : company.careers_url ? (
                  <a
                    href={company.careers_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                  >
                    Careers
                  </a>
                ) : null}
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

        {/* Remote Hiring Profile */}
        {insights && (
          <section className="mt-10">
            <h2 className="text-2xl font-semibold mb-4">Remote Hiring Profile</h2>
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3 text-sm text-muted-foreground">
                <p>
                  {(() => {
                    const regionsLabel = formatHiringRegions(insights.hiringRegions);
                    const remoteLevelLabel = getRemoteLevelLabel(insights.remoteLevel)?.toLowerCase() || 'flexible';

                    let text = `${company.name} hires remote teams`;
                    if (regionsLabel) {
                      text += ` across ${regionsLabel}`;
                    }
                    text += ` with a ${remoteLevelLabel} approach to remote work.`;
                    if (realJobCount > 0) {
                      text += ` They currently have ${realJobCount} remote position${realJobCount !== 1 ? 's' : ''} listed on WorkAnywhere.pro.`;
                    }
                    return text;
                  })()}
                </p>
              </div>
              <div className="rounded-2xl border bg-card/60 p-4 text-sm space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Remote level:</span>
                  <span className="font-medium text-emerald-700 dark:text-emerald-300">
                    {getRemoteLevelLabel(insights.remoteLevel) || 'Unknown'}
                  </span>
                </div>
                {formatHiringRegions(insights.hiringRegions) && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Hiring regions:</span>
                    <span className="font-medium">{formatHiringRegions(insights.hiringRegions)}</span>
                  </div>
                )}
                {insights.coreTimezones && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Core timezones:</span>
                    <span className="font-medium">{insights.coreTimezones}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Remote roles on WA.pro:</span>
                  <span className="font-medium">
                    {realJobCount}
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Company Description */}
        <section className="mt-6 pt-6 border-t border-border">
          <h2 className="text-lg font-semibold text-foreground mb-2">
            About {decodedCompanyName}
          </h2>
          <p className="text-sm text-muted-foreground whitespace-pre-line">
            {company.description || "No description available yet."}
          </p>
        </section>

        {/* Tech Stack */}
        {company.techStack && (
          <CompanyTechStackSection techStack={company.techStack} />
        )}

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

        {/* Roles & Teams We Hire For */}
        {insights && insights.roleMix.length > 0 && (
          <section className="mt-8 pt-6 border-t border-border">
            <h2 className="text-xl font-semibold mb-3">Roles & Teams We Hire For</h2>
            <div className="space-y-3">
              {insights.roleMix.map((item) => (
                <div key={item.key} className="space-y-1">
                  <div className="flex justify-between text-sm">
                    <span>{item.label}</span>
                    <span className="text-muted-foreground">{item.percent}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted">
                    <div
                      className="h-2 rounded-full bg-emerald-500"
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Skills & Tools You'll Use */}
        {insights && insights.skillsSnapshot.length > 0 && (
          <section className="mt-8 pt-6 border-t border-border">
            <h2 className="text-xl font-semibold mb-3">Skills & Tools You'll Use</h2>
            <div className="flex flex-wrap gap-2">
              {insights.skillsSnapshot.map((skill) => {
                const skillSlug = getSlugForSkillLabel(skill);
                const hasCanonicalPage = isKnownSkill(skillSlug);

                if (hasCanonicalPage) {
                  return (
                    <Tooltip key={skill} side="top">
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
                    key={skill}
                    className="inline-flex items-center rounded-full bg-muted px-2.5 py-1 text-xs font-medium text-muted-foreground"
                  >
                    {skill}
                  </span>
                );
              })}
            </div>
          </section>
        )}

        {/* Jobs Section */}
        <section className="mt-8 pt-8 border-t border-border">
          {/* Hiring Activity Banner */}
          {insights && (
            <div className="mb-4 rounded-xl border bg-muted/60 p-3 text-sm flex flex-col md:flex-row md:items-center md:justify-between gap-2">
              <div>
                <span className="font-medium">Hiring status: </span>
                <span className={getHiringStatusColorClass(insights.hiringStatus)}>
                  {getHiringStatusLabel(insights.hiringStatus) ?? 'Unknown'}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                {insights.recentJobCount30d > 0
                  ? `${insights.recentJobCount30d} new role${insights.recentJobCount30d !== 1 ? 's' : ''} in the last 30 days`
                  : 'No new roles in the last 30 days'}
                {insights.lastJobPostedAt && (
                  <>
                    {' · '}
                    Last remote job posted{' '}
                    {formatDistanceToNow(new Date(insights.lastJobPostedAt), {
                      addSuffix: true,
                    })}
                  </>
                )}
              </div>
            </div>
          )}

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
                    <span>{normalizeLocationLabel(job.location)}</span>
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

        {/* People also viewed */}
        <PeopleAlsoViewedCompanies
          companies={relatedCompanies.map((rc): PeopleAlsoViewedCompany => ({
            slug: rc.slug,
            name: rc.name,
            description: rc.tagline || rc.description || '',
            logoUrl: rc.logo_url,
            openRolesLabel:
              typeof rc.open_positions_count === 'number' && rc.open_positions_count > 0
                ? `${rc.open_positions_count} open role${rc.open_positions_count > 1 ? 's' : ''}`
                : undefined,
          }))}
          subtitle={company.industry ? `Other companies hiring in ${company.industry}` : undefined}
        />
      </div>
      </main>
    </>
  );
}

