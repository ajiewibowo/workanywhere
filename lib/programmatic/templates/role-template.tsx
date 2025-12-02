import { ProgrammaticRoleConfig, ProgrammaticJobItem } from "../types";
import { RoleOverviewBlock } from "../block-composer/role-overview";
import { RoleSalaryBlock } from "../block-composer/role-salary";
import { RoleQuickFactsBlock } from "../block-composer/role-quick-facts";
import { RoleSkillsBlock } from "../block-composer/role-skills";
import { RoleMarketInsightsBlock } from "../block-composer/role-market-insights";
import { RoleJobTrendBlock } from "../block-composer/role-job-trend";
import { RoleKeywordsBlock } from "../block-composer/role-keywords";
import { LiveJobsBlock } from "../block-composer/live-jobs";
import { RoleRelatedRolesBlock } from "../block-composer/role-related-roles";
import { RoleInternalLinksBlock } from "../block-composer/role-internal-links";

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

  return (
    <>
      <script
        type="application/ld+json"
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <RoleOverviewBlock config={config} />
        <RoleSalaryBlock roleSlug={config.slug} />
        <RoleQuickFactsBlock roleSlug={config.slug} />
        <RoleSkillsBlock config={config} />
        <RoleRelatedRolesBlock roleSlug={config.slug} />
        <RoleInternalLinksBlock roleSlug={config.slug} categoryLabel={config.label} />
        <RoleMarketInsightsBlock roleSlug={config.slug} />
        <RoleJobTrendBlock roleSlug={config.slug} />
        <RoleKeywordsBlock roleSlug={config.slug} />
        <LiveJobsBlock role={config} jobs={jobs} />
      </div>
    </>
  );
}

