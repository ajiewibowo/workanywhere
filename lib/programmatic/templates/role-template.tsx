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

interface RoleTemplateProps {
  config: ProgrammaticRoleConfig;
  jobs: ProgrammaticJobItem[];
}

export function RoleTemplate({ config, jobs }: RoleTemplateProps) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: config.seoTitle,
    description: config.seoDescription,
    url: config.canonicalUrl,
    mainEntity: {
      "@type": "ItemList",
      name: config.seoTitle,
      description: config.seoDescription,
      numberOfItems: jobs.length,
      itemListElement: jobs.map((job, index) => {
        const item: Record<string, any> = {
          "@type": "ListItem",
          position: index + 1,
          item: {
            "@type": "JobPosting",
            title: job.title,
            hiringOrganization: {
              "@type": "Organization",
              name: job.company,
            },
            jobLocation: {
              "@type": "Place",
              name: job.location,
            },
          },
        };
        if (job.salary) {
          item.item.baseSalary = {
            "@type": "MonetaryAmount",
            currency: "USD",
            value: {
              "@type": "QuantitativeValue",
              value: job.salary,
            },
          };
        }
        return item;
      }),
    },
  };

  // Get skills and salary data for JSON-LD
  const skills = getSkillsForSlug(config.slug);
  const salaryData = getRoleSalary(config.slug);

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <RoleJsonLd
        input={{
          slug: config.slug,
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
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* LEFT COLUMN - Main Content */}
          <div className="lg:col-span-2">
            <RoleOverviewBlock config={config} />
            <RoleSalaryBlock roleSlug={config.slug} />
            <RoleRelatedRolesBlock roleSlug={config.slug} />
            <RoleInternalLinksBlock roleSlug={config.slug} categoryLabel={config.label} />
          </div>

          {/* RIGHT COLUMN - Sidebar */}
          <div className="lg:col-span-1 space-y-6">
            <RoleQuickFactsBlock roleSlug={config.slug} />
            <RoleSkillsBlock config={config} />
            <RoleMarketInsightsBlock roleSlug={config.slug} />
            <RoleJobTrendBlock roleSlug={config.slug} />
            <RoleKeywordsBlock roleSlug={config.slug} />
          </div>
        </div>

        {/* Full Width - Below 2-Column Layout */}
        <LiveJobsBlock role={config} jobs={jobs} />
      </div>
    </>
  );
}

