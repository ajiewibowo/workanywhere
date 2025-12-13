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

// Phase 36: Support both RoleInsightsData types (lib/roles and lib/programmatic/data)
type FlexibleRoleInsights = {
  slug?: string;
  relatedRoles?: Array<{ title: string; slug: string; match?: number; matchScore?: number }>;
  pathways?: Array<{ title: string; description?: string; slug?: string }>;
  salary?: {
    low?: number | null;
    high?: number | null;
    min?: number | null;
    max?: number | null;
  };
  quickFactsList?: Array<{ id: string; value?: string }>;
};

interface RoleInsightsSectionProps {
  data: RoleInsightsData | FlexibleRoleInsights;
}

export async function RoleInsightsSection({ data }: RoleInsightsSectionProps) {
  const normalizedSlug = normalizeRoleSlug(data.slug ?? "");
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
      {/* --- TWO COLUMN LAYOUT (STICKY LEFT) --- */}
      <div className="flex flex-col lg:flex-row gap-12 lg:gap-16">
        {/* LEFT COLUMN – STICKY */}
        <div className="flex-1 lg:sticky lg:top-28 self-start space-y-10">
          <HeroInsights config={templateConfig} />
          <SalarySnapshotInsights insights={data as any} />
          <div className="h-px border-wa-subtle my-12" />
          <RelatedRolesInsights
            relatedRoles={data.relatedRoles ?? []}
          />
        </div>

        {/* RIGHT SIDEBAR – NORMAL SCROLL */}
        <aside className="w-full lg:w-[340px] space-y-8">
          <QuickFactsInsights roleSlug={normalizedSlug as ProgrammaticRoleSlug} />
          <KeySkillsInsights config={templateConfig} />
          {/* STEP 5: Pass metrics from ROLE_INSIGHTS_DATA to blocks */}
          <MarketInsightsBlock 
            roleSlug={normalizedSlug as ProgrammaticRoleSlug} 
            metrics={(data as any).metrics}
          />
          <JobTrendsBlock 
            roleSlug={normalizedSlug as ProgrammaticRoleSlug} 
            metrics={(data as any).metrics}
          />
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
