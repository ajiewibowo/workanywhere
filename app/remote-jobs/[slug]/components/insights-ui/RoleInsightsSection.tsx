// app/remote-jobs/[slug]/components/insights-ui/RoleInsightsSection.tsx

import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import { normalizeRoleSlug } from "@/lib/programmatic/utils/normalize-role-slug";
import type { RoleInsightsData } from "@/lib/roles/get-role-insights-data";
import { HeroInsights } from "./HeroInsights";
import { SalarySnapshotInsights } from "./SalarySnapshotInsights";
import { QuickFactsInsights } from "./QuickFactsInsights";
import { KeySkillsInsights } from "./KeySkillsInsights";
import { RelatedRolesInsights } from "./RelatedRolesInsights";
import { MarketInsightsBlock } from "./MarketInsightsBlock";
import { JobTrendsBlock } from "./JobTrendsBlock";
import { RoleKeywordsBlock } from "@/lib/programmatic/block-composer/role-keywords";
import { LiveJobsBlock } from "@/lib/programmatic/block-composer/live-jobs";
import { RoleInternalLinksBlock } from "@/lib/programmatic/block-composer/role-internal-links";
import { CareerClusterNavigation } from "@/lib/programmatic/block-composer/career-cluster-navigation";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import type { ProgrammaticRoleConfig, ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface RoleInsightsSectionProps {
  data: RoleInsightsData;
}

export async function RoleInsightsSection({ data }: RoleInsightsSectionProps) {
  const normalizedSlug = normalizeRoleSlug(data.slug);
  const roleConfig = getRoleConfig(normalizedSlug);

  if (!roleConfig) {
    return null;
  }

  const seo = resolveSeoForRole(roleConfig);

  // Build template config for RoleTemplate compatibility
  const templateConfig: ProgrammaticRoleConfig = {
    slug: roleConfig.slug as ProgrammaticRoleSlug,
    label: roleConfig.title,
    h1: roleConfig.title,
    seoTitle: seo.title,
    seoDescription: seo.description,
    path: `/remote-jobs/${roleConfig.slug}`,
    canonicalUrl: `https://www.workanywhere.pro/remote-jobs/${roleConfig.slug}`,
  };

  // Fetch jobs for this role
  const jobs = await loadProgrammaticJobsForRole(roleConfig.slug as ProgrammaticRoleSlug);

  return (
    <div className="mx-auto w-full max-w-[1152px] px-4 lg:px-8 pt-10 pb-14">
      <div className="grid gap-12 lg:gap-16 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        {/* LEFT COLUMN - Main Content */}
        <div className="space-y-12 lg:sticky lg:top-24">
          <HeroInsights config={templateConfig} />
          <SalarySnapshotInsights roleSlug={normalizedSlug as ProgrammaticRoleSlug} />
          <div className="h-px border-wa-subtle my-12" />
          <RelatedRolesInsights roleSlug={normalizedSlug as ProgrammaticRoleSlug} />
        </div>

        {/* RIGHT COLUMN - Sidebar */}
        <aside className="space-y-16">
          <QuickFactsInsights roleSlug={normalizedSlug as ProgrammaticRoleSlug} />
          <KeySkillsInsights config={templateConfig} />
          <MarketInsightsBlock roleSlug={normalizedSlug as ProgrammaticRoleSlug} />
          <JobTrendsBlock roleSlug={normalizedSlug as ProgrammaticRoleSlug} />
          <RoleKeywordsBlock roleSlug={normalizedSlug as ProgrammaticRoleSlug} />
        </aside>
      </div>

      {/* Full Width - Below 2-Column Layout */}
      <div className="order-3 mt-12 border-t border-wa-subtle pt-12">
        <LiveJobsBlock role={templateConfig} jobs={jobs} />
      </div>

      {/* Full Width - More in Category and Career Clusters */}
      <div className="mt-12 space-y-12">
        <RoleInternalLinksBlock roleSlug={normalizedSlug as ProgrammaticRoleSlug} categoryLabel={templateConfig.label} />
        <CareerClusterNavigation />
      </div>
    </div>
  );
}
