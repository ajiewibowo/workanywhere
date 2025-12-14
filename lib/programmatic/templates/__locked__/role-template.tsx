/**
 * ⚠️ ROLE TEMPLATE — LAYOUT LOCKED ⚠️
 *
 * This layout is FINAL and intentionally frozen.
 * 
 * DO NOT:
 * - Reorder sections
 * - Add/remove sections
 * - Change grid, spacing, or JSX structure
 * - Refactor this file unless explicitly approved
 * - Modify for SEO/content changes (all changes must happen in DATA layer)
 *
 * DATA LAYER RULES:
 * - Data MUST be normalized BEFORE entering this template
 * - SEO content source: role_enriched (GPT-4o-mini output)
 * - Slot/template engine: NOT used for canonical role pages
 * - All SEO changes must happen in normalizeRolePageData.ts or data loaders
 *
 * Layout stability > feature velocity.
 *
 * Locked on: 2025-12-14
 * SEO Pipeline Locked: 2025-01-XX
 */

import { ProgrammaticRoleConfig, ProgrammaticJobItem } from "../../types";
import { RoleOverviewBlock } from "../../block-composer/role-overview";
import { RoleSalaryBlock } from "../../block-composer/role-salary";
import { RoleQuickFactsBlock } from "../../block-composer/role-quick-facts";
import { RoleSkillsBlock, getSkillsForSlug } from "../../block-composer/role-skills";
import { RoleMarketInsightsBlock } from "../../block-composer/role-market-insights";
import { RoleJobTrendBlock } from "../../block-composer/role-job-trend";
import { RoleKeywordsBlock } from "../../block-composer/role-keywords";
import { LiveJobsBlock } from "../../block-composer/live-jobs";
import { RoleRelatedRolesBlock } from "../../block-composer/role-related-roles";
import { RoleInternalLinksBlock } from "../../block-composer/role-internal-links";
import { RoleJsonLd } from "../../block-composer/role-jsonld";
import { getRoleSalary } from "../../data/salary-static";
import { CareerClusterNavigation } from "../../block-composer/career-cluster-navigation";
import { normalizeRoleSlug } from "../../utils/normalize-role-slug";
import type { NormalizedRolePageData } from "@/lib/role-page/normalizeRolePageData";
import { SeoSection } from "@/app/remote-jobs/[slug]/components/seo-blocks/SeoSection";
import { loadSeoBlocks } from "../../slots/load-seo-blocks";
import type { SeoBlocks } from "../../slots/load-seo-blocks";
import { QuickFacts } from "@/components/role/QuickFacts";

interface RoleTemplateProps {
  config: ProgrammaticRoleConfig;
  data: NormalizedRolePageData;
}

/**
 * Convert normalized SEO content into SeoBlocks format
 * Priority: GPT enrichment > legacy SEO template fallback
 */
function convertNormalizedSeoToBlocks(
  seoContent: NormalizedRolePageData["seoContent"],
  faq: NormalizedRolePageData["faq"]
): Partial<SeoBlocks> {
  // Extract GPT enrichment fields from normalized seoContent
  let longForm: string | null = null;
  let skillInsights: string | null = null;
  let marketSignals: string | null = null;
  
  // Build longForm from intro + non-skill/market sections
  const longFormParts: string[] = [];
  
  if (seoContent.intro && seoContent.intro.trim().length > 0) {
    longFormParts.push(seoContent.intro.trim());
  }
  
  // Process sections: extract skillInsights and marketSignals separately
  if (seoContent.sections && seoContent.sections.length > 0) {
    seoContent.sections.forEach((section) => {
      const heading = section.heading?.toLowerCase() || "";
      const content = section.content?.trim() || "";
      
      if (!content) return;
      
      // Extract skillInsights from "Key Skills" section
      if (heading.includes("skill") || heading.includes("key skills")) {
        skillInsights = content;
      }
      // Extract marketSignals from "Market Insights" section
      else if (heading.includes("market") || heading.includes("insight")) {
        marketSignals = content;
      }
      // Everything else goes into longForm
      else {
        if (heading) {
          longFormParts.push(`\n\n## ${section.heading.trim()}\n\n${content}`);
        } else {
          longFormParts.push(`\n\n${content}`);
        }
      }
    });
  }
  
  longForm = longFormParts.length > 0 ? longFormParts.join("") : null;
  
  // Convert normalized FAQ to SeoBlocks FAQ format
  const faqBlocks = faq.map((item) => ({
    question: item.q,
    answer: item.a,
  }));
  
  return {
    longForm,
    faq: faqBlocks,
    skillInsights,
    marketSignals,
    careerPathways: [],
  };
}

export async function RoleTemplate({ config, data }: RoleTemplateProps) {
  // Normalize slug for consistent roleConfig access
  const normalizedSlug = normalizeRoleSlug(config.slug);

  // Defensive normalization: Ensure jobs is always a safe array
  const safeJobs = Array.isArray(data.jobs) ? data.jobs : [];

  // Get skills and salary data for JSON-LD (using normalized slug)
  const skills = getSkillsForSlug(normalizedSlug);
  const salaryData = getRoleSalary(normalizedSlug);

  // Wire SEO content: Priority order - GPT enrichment > legacy SEO template fallback
  const normalizedSeoBlocks = convertNormalizedSeoToBlocks(data.seoContent, data.faq);
  const legacySeoBlocks = await loadSeoBlocks(normalizedSlug);
  
  // Merge with explicit priority: GPT enrichment (normalized) > legacy template
  // If GPT field exists and is not empty → use GPT, otherwise fall back to legacy
  const seoBlocks: SeoBlocks = {
    // Priority 1: GPT longForm, Priority 2: Legacy longForm
    longForm: normalizedSeoBlocks.longForm ?? legacySeoBlocks.longForm ?? null,
    // Priority 1: GPT FAQ, Priority 2: Legacy FAQ
    faq: normalizedSeoBlocks.faq && normalizedSeoBlocks.faq.length > 0
      ? normalizedSeoBlocks.faq
      : legacySeoBlocks.faq,
    // Priority 1: GPT skillInsights, Priority 2: Legacy skillInsights
    skillInsights: normalizedSeoBlocks.skillInsights ?? legacySeoBlocks.skillInsights ?? null,
    // Priority 1: GPT marketSignals, Priority 2: Legacy marketSignals
    marketSignals: normalizedSeoBlocks.marketSignals ?? legacySeoBlocks.marketSignals ?? null,
    // Legacy pathways only (not in GPT enrichment)
    careerPathways: legacySeoBlocks.careerPathways,
  };

  // ⚠️ SALARY RESOLUTION - Single source of truth
  // Priority: static snapshot → slot-based data (fallback)
  // Transform slot data (low/high) to match RoleSalaryBlock format (min/max)
  const staticSalaryData = getRoleSalary(normalizedSlug);
  const slotSalary = data.slots?.salary ?? data.salary ?? null;

  const resolvedSalary =
    staticSalaryData ??
    (slotSalary?.low && slotSalary?.high
      ? {
          min: slotSalary.low,
          max: slotSalary.high,
          currency: "USD" as const,
          period: "year" as const,
          region: "Global remote",
        }
      : null);

  // ⚠️ QUICK FACTS GUARD - Prevent duplicate blocks
  const staticQuickFacts = data.quickFacts ?? [];
  const hasPremiumQuickFacts = Boolean(staticQuickFacts.length > 0);

  const slotQuickFacts = data.slots?.quickFacts ?? (data.quickFacts.length > 0 ? data.quickFacts : null);

  const shouldRenderSlotQuickFacts = !hasPremiumQuickFacts && Boolean(
    slotQuickFacts && Array.isArray(slotQuickFacts) && slotQuickFacts.length > 0
  );

  return (
    <>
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
            {resolvedSalary && (
              <RoleSalaryBlock salary={resolvedSalary} />
            )}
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

        {/* === Role Insights (Conditional) === */}
        {shouldRenderSlotQuickFacts && (
          <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="lg:col-span-1">
              <QuickFacts role={{
                slots: {
                  quickFacts: slotQuickFacts,
                },
                quick_facts: data.quickFacts.length > 0 ? data.quickFacts : null,
              }} />
            </div>
          </div>
        )}

        {/* Full Width - Live Jobs */}
        <div className="border-t border-wa-subtle pt-10 md:pt-12">
          <LiveJobsBlock role={config} jobs={safeJobs} />
        </div>

        {/* Full Width - SEO Content Section */}
        <SeoSection blocks={seoBlocks} />

        {/* Full Width - SEO Navigation Blocks */}
        <div className="border-t border-wa-subtle pt-10 md:pt-12 space-y-10 md:space-y-12">
          <RoleInternalLinksBlock roleSlug={normalizedSlug} categoryLabel={config.label} />
          <CareerClusterNavigation />
        </div>
      </div>
    </>
  );
}

