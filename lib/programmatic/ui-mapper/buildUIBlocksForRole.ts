// lib/programmatic/ui-mapper/buildUIBlocksForRole.ts
// Phase 31: UI Mapper untuk canonical roles

import type { CanonicalRole } from "../data/canonical-roles";

export type UIBlock = {
  type: "overview" | "skills" | "signals" | "salary" | "responsibilities";
  data: Record<string, unknown>;
  zone?: "below-hero" | "above-hero"; // PATCH 3: Zone for filtering blocks
};

export type UIBlocks = UIBlock[];

type BuildUIBlocksInput = {
  canonical: CanonicalRole;
  enriched: Record<string, unknown> | null;
  slug: string;
};

/**
 * Build UI blocks for canonical roles
 * Combines canonical metadata with enriched data
 */
export function buildUIBlocksForRole(input: BuildUIBlocksInput): UIBlocks {
  const { canonical, enriched, slug } = input;

  const blocks: UIBlocks = [];

  // Helper: safely get string value
  const asString = (val: unknown): string | null =>
    typeof val === "string" && val.length > 0 ? val : null;

  // Helper: safely get number value
  const asNumber = (val: unknown): number | null =>
    typeof val === "number" ? val : null;

  // Helper: safely get array
  const asArray = (val: unknown): string[] => {
    if (Array.isArray(val)) {
      return val.filter((item): item is string => typeof item === "string");
    }
    return [];
  };

  // --- BLOCK 1: OVERVIEW ---
  blocks.push({
    type: "overview",
    zone: "below-hero", // PATCH 3: All Phase31 blocks are below-hero
    data: {
      title: asString(enriched?.title) || asString(enriched?.label) || canonical.label,
      summary: asString(enriched?.summary) || asString(enriched?.hero) || null,
      family: canonical.family,
      group: canonical.group,
      slug: slug,
    },
  });

  // --- BLOCK 2: SKILLS ---
  const skills = asArray(enriched?.skills);
  blocks.push({
    type: "skills",
    zone: "below-hero", // PATCH 3: All Phase31 blocks are below-hero
    data: {
      skills: skills.length > 0 ? skills : null,
      topSkills: asArray(enriched?.top_skills || enriched?.topSkills),
    },
  });

  // --- BLOCK 3: MARKET SIGNALS (Phase 33: Enhanced with Metrics Engine v2) ---
  const marketSignals = enriched?.marketSignals as Record<string, unknown> | null | undefined;

  blocks.push({
    type: "signals",
    zone: "below-hero", // PATCH 3: All Phase31 blocks are below-hero
    data: {
      // Existing Phase 33 metrics
      activity: asString(enriched?.market_activity) || asString(enriched?.activity_level) || null,
      openings: asNumber(enriched?.activeJobsCount) || asNumber(enriched?.openings_global) || asNumber(enriched?.active_roles) || null,
      trend: asString(enriched?.trendLabel) || asString(enriched?.trend_velocity) || asString(enriched?.trend) || null,
      velocity: asString(enriched?.velocity) || null,
      demandLevel: asString(enriched?.demand_level) || null,
      dominantTech: asString(enriched?.dominantTech) || null,
      jobsLast30Days: asNumber(enriched?.jobsLast30Days) || null,

      // Phase 34 – Market Signals v1
      demandTag: asString(marketSignals?.demandTag) || null,
      demandLabel: asString(marketSignals?.demandLabel) || null,
      hiringActivity: asString(marketSignals?.velocity) || null,
      outlook: asString(marketSignals?.trendLabel) || null,
      outlookDescription: asString(marketSignals?.trendDescription) || null,
      techSummary: asString(marketSignals?.dominantTechSummary) || null,
      activeRolesLabel: asString(marketSignals?.activeRolesLabel) || null,
      jobsLast30DaysLabel: asString(marketSignals?.jobsLast30DaysLabel) || null,
    },
  });

  // --- BLOCK 4: QUICK FACTS ---
  // REMOVED: QuickFacts bypassed from UI mapper - using legacy component instead
  // Legacy QuickFacts is rendered via RoleQuickFactsBlock in RoleTemplate

  // --- BLOCK 5: SALARY (if available) ---
  const salaryMin = asNumber(enriched?.salary_min) || asNumber(enriched?.salaryMin);
  const salaryMax = asNumber(enriched?.salary_max) || asNumber(enriched?.salaryMax);
  const salaryMedian = asNumber(enriched?.salary_median) || asNumber(enriched?.salaryMedian);

  const hasAnySalary = salaryMin != null || salaryMax != null || salaryMedian != null;

  if (hasAnySalary) {
    blocks.push({
      type: "salary",
      zone: "below-hero", // PATCH 3: All Phase31 blocks are below-hero
      data: {
        min: salaryMin,
        max: salaryMax,
        median: salaryMedian || null,
        region: asString(enriched?.salary_region) || "Global",
      },
    });
  } else {
    console.warn('[SALARY_OVERVIEW_SKIPPED]', slug, { salaryMin, salaryMax, salaryMedian });
  }

  // --- BLOCK 6: RESPONSIBILITIES (if available) ---
  const responsibilities = asArray(enriched?.responsibilities);
  if (responsibilities.length > 0) {
    blocks.push({
      type: "responsibilities",
      zone: "below-hero", // PATCH 3: All Phase31 blocks are below-hero
      data: {
        responsibilities,
      },
    });
  }

  console.log("[buildUIBlocksForRole] Built", blocks.length, "blocks for", slug);

  return blocks;
}
