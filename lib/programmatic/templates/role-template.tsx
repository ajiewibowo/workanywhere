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

  // Get skills and salary data for JSON-LD
  const skills = getSkillsForSlug(config.slug);
  const salaryData = getRoleSalary(config.slug);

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
      <div className="mx-auto w-full max-w-[1152px] px-4 lg:px-8 py-10 lg:py-12">
        <div className="grid gap-12 lg:gap-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          {/* LEFT COLUMN - Main Content */}
          <div className="space-y-16">
            <RoleOverviewBlock config={config} />
            <RoleSalaryBlock roleSlug={config.slug} />
            <div className="h-px border-subtle my-10" />
            <RoleRelatedRolesBlock roleSlug={config.slug} />
            <RoleInternalLinksBlock roleSlug={config.slug} categoryLabel={config.label} />
          </div>

          {/* RIGHT COLUMN - Sidebar */}
          <aside className="space-y-20">
            <RoleQuickFactsBlock roleSlug={config.slug} />
            <RoleSkillsBlock config={config} />
            <RoleMarketInsightsBlock roleSlug={config.slug} />
            <RoleJobTrendBlock roleSlug={config.slug} />
            <RoleKeywordsBlock roleSlug={config.slug} />
          </aside>
        </div>

        {/* Full Width - Below 2-Column Layout */}
        <div className="order-3 mt-10 sm:mt-12 border-t border-subtle pt-8 sm:pt-10">
          <LiveJobsBlock role={config} jobs={jobs} />
        </div>
      </div>
    </>
  );
}

