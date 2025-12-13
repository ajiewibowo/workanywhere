import { ProgrammaticRoleConfig, ProgrammaticJobItem } from "../types";
import { RoleOverviewBlock } from "../block-composer/role-overview";
import { RoleSalaryBlock } from "../block-composer/role-salary";
import { RoleQuickFactsBlock } from "../block-composer/role-quick-facts";
import { RoleSkillsBlock, getSkillsForSlug } from "../block-composer/role-skills";
import { RoleMarketInsightsBlock } from "../block-composer/role-market-insights";
import { RoleJobTrendBlock } from "../block-composer/role-job-trend";
import { RoleKeywordsBlock } from "../block-composer/role-keywords";
import { LiveJobsBlock } from "../block-composer/live-jobs";
import { RoleRelatedRolesBlock } from "../block-composer/role-related-roles";
import { RoleInternalLinksBlock } from "../block-composer/role-internal-links";
import { RoleJsonLd } from "../block-composer/role-jsonld";
import { getRoleSalary } from "../data/salary-static";
import { CareerClusterNavigation } from "../block-composer/career-cluster-navigation";
import { normalizeRoleSlug } from "../utils/normalize-role-slug";

interface RoleTemplateProps {
  config: ProgrammaticRoleConfig;
  jobs: ProgrammaticJobItem[];
}

/**
 * Defensive helper: Normalize array values (handles null, undefined, single values, arrays)
 */
function asArray<T>(value: T[] | T | null | undefined): T[] {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value];
}

/**
 * Defensive helper: Safe market insights structure
 */
type MarketInsightsSafe = {
  demand_level?: string;
  hiring_countries: string[];
  trend?: string;
  ai_impact?: string;
};

function getSafeMarketInsights(role: any): MarketInsightsSafe {
  const raw = role?.market_insights || {};
  return {
    demand_level: raw.demand_level ?? undefined,
    hiring_countries: asArray<string>(raw.hiring_countries ?? []),
    trend: raw.trend ?? undefined,
    ai_impact: raw.ai_impact ?? undefined,
  };
}

export function RoleTemplate({ config, jobs }: RoleTemplateProps) {
  // Normalize slug for consistent roleConfig access
  const normalizedSlug = normalizeRoleSlug(config.slug);

  // DISABLED: Legacy CollectionPage JSON-LD with invalid JobPosting items
  // This has been replaced with the new @graph JSON-LD engine
  // (BreadcrumbList + Occupation + MonetaryAmountDistribution + FAQ)
  // const jsonLd = {
  //   "@context": "https://schema.org",
  //   "@type": "CollectionPage",
  //   name: config.seoTitle,
  //   description: config.seoDescription,
  //   url: config.canonicalUrl,
  //   mainEntity: {
  //     "@type": "ItemList",
  //     name: config.seoTitle,
  //     description: config.seoDescription,
  //     numberOfItems: jobs.length,
  //     itemListElement: jobs.map((job, index) => {
  //       const item: Record<string, any> = {
  //         "@type": "ListItem",
  //         position: index + 1,
  //         item: {
  //           "@type": "JobPosting",
  //           title: job.title,
  //           hiringOrganization: {
  //             "@type": "Organization",
  //             name: job.company,
  //           },
  //           jobLocation: {
  //             "@type": "Place",
  //             name: job.location,
  //           },
  //         },
  //       };
  //       if (job.salary) {
  //         item.item.baseSalary = {
  //           "@type": "MonetaryAmount",
  //           currency: "USD",
  //           value: {
  //             "@type": "QuantitativeValue",
  //             value: job.salary,
  //           },
  //         };
  //       }
  //       return item;
  //     }),
  //   },
  // };

  // Defensive normalization: Ensure jobs is always a safe array
  const safeJobs = Array.isArray(jobs) ? jobs : [];

  // Defensive normalization: Extract extended role data if available (for future use)
  const extendedRoleData = (config as any);
  const salary = extendedRoleData?.salary_range ?? null;
  const safeSalary =
    salary && typeof salary === "object" && typeof salary.min === "number" && typeof salary.max === "number"
      ? salary
      : null;

  const safeSkillClusters = asArray<string>(extendedRoleData?.skill_clusters);
  const safeRelatedRoles = asArray<string>(extendedRoleData?.related_roles);
  const safeMarketInsights = getSafeMarketInsights(extendedRoleData);

  const hasMarketInsights =
    safeMarketInsights.hiring_countries.length > 0 ||
    !!safeMarketInsights.trend ||
    !!safeMarketInsights.ai_impact;

  // Get skills and salary data for JSON-LD (using normalized slug)
  const skills = getSkillsForSlug(normalizedSlug);
  const salaryData = getRoleSalary(normalizedSlug);

  return (
    <>
      {/* DISABLED: Legacy CollectionPage JSON-LD script - replaced with new @graph engine */}
      {/* <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      /> */}
      <RoleJsonLd
        input={{
          slug: normalizedSlug,
          title: config.label,
          description: config.seoDescription,
          skills,
          salaryMin: salaryData?.min,
          salaryMax: salaryData?.max,
          currency: "USD",
          remoteFriendly: true,
          categoryLabel: config.label,
        }}
      />
      <div className="mx-auto w-full max-w-[1152px] px-4 lg:px-8 pt-10 pb-14 space-y-12 md:space-y-16">
        {/* Hero + Sidebar Grid */}
        <div className="grid gap-8 lg:gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {/* LEFT COLUMN - Sticky Main Content */}
          <div className="space-y-8 md:space-y-10 lg:sticky lg:top-28 lg:self-start">
            <RoleOverviewBlock config={config} />
            <RoleSalaryBlock roleSlug={normalizedSlug} />
            <div className="border-t border-wa-subtle pt-8 md:pt-10 mt-10 md:mt-12">
              <RoleRelatedRolesBlock roleSlug={normalizedSlug} />
            </div>
          </div>

          {/* RIGHT COLUMN - Normal Scrolling Sidebar */}
          <aside className="space-y-6 md:space-y-8">
            <RoleQuickFactsBlock roleSlug={normalizedSlug} />
            <RoleSkillsBlock roleSlug={normalizedSlug} />
            <RoleMarketInsightsBlock roleSlug={normalizedSlug} />
            <RoleJobTrendBlock roleSlug={normalizedSlug} />
            <RoleKeywordsBlock roleSlug={normalizedSlug} />
          </aside>
        </div>

        {/* Full Width - Live Jobs */}
        <div className="border-t border-wa-subtle pt-10 md:pt-12">
          <LiveJobsBlock role={config} jobs={safeJobs} />
        </div>

        {/* Full Width - SEO Navigation Blocks */}
        <div className="border-t border-wa-subtle pt-10 md:pt-12 space-y-10 md:space-y-12">
          <RoleInternalLinksBlock roleSlug={normalizedSlug} categoryLabel={config.label} />
          <CareerClusterNavigation />
        </div>
      </div>
    </>
  );
}

