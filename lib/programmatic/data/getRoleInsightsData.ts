// lib/programmatic/data/getRoleInsightsData.ts
// MODE: server-only

import { getRoleMetrics } from "./role-metrics";
import {
  normalizeMarketInsights,
  normalizeJobTrends,
  NormalizedMarketInsights,
  NormalizedJobTrends,
} from "./insights-normalizer";
import {
  getCanonicalRoleMetadata,
  isCanonicalRoleSlug,
} from "../role/canonicalRoleRegistry";
import { ROLE_ALIAS_MAP } from "../roles/role-alias-map";
import { buildUIBlocksForRole, type UIBlocks } from "../ui-mapper/buildUIBlocksForRole";
import { ensureRoleEnriched } from "../role/ensureRoleEnriched";
import { validateRoleData } from "../role/validateRoleData";
import { fetchRoleMetrics } from "../metrics/fetchRoleMetrics";
import { computeMarketSignals } from "../metrics/marketSignals";

export interface RoleInsightsData {
  title: string;
  summary: string;
  salary: {
    min: number | null;
    max: number | null;
    // Phase 36: Add low/high aliases for RoleSalaryBlock compatibility
    low?: number | null;
    high?: number | null;
  };
  techStack: string[];
  skills: string[];
  relatedRoles: {
    title: string;
    slug: string;
    match: number;
  }[];
  marketInsights: NormalizedMarketInsights;
  jobTrends: NormalizedJobTrends;
  responsibilities: string[];
  // Phase 31: UI Mapper blocks for canonical roles
  slug?: string;
  canonical?: ReturnType<typeof getCanonicalRoleMetadata>;
  uiBlocks?: UIBlocks | null;
  validation?: ReturnType<typeof validateRoleData>;
  overview?: string;
  quickfacts?: any;
  signals?: any[];
  quickFactsList?: Array<{ id: string; value?: string }>;
}

export async function getRoleInsightsData(slug: string): Promise<RoleInsightsData> {
  try {
    // Normalize slug
    const normalizedSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");

    // 🔹 Coba resolve ke canonical role (jika ada)
    const canonicalMeta = getCanonicalRoleMetadata(normalizedSlug);
    const effectiveSlug = canonicalMeta?.slug ?? normalizedSlug;

    console.log("[DEBUG_ROLE_INSIGHTS_SLUGS]", {
      rawSlug: slug,
      normalizedSlug,
      canonicalSlug: canonicalMeta?.slug ?? null,
      canonicalFamily: canonicalMeta?.family ?? null,
    });

    // Use alias map for metrics (e.g., sre-engineer -> site-reliability-engineer)
    const metricsRole = ROLE_ALIAS_MAP[effectiveSlug] ?? effectiveSlug;
    const metrics: any = await getRoleMetrics(metricsRole);

    const arr = (value: any) => (Array.isArray(value) ? value : []);
    const str = (value: any) => (typeof value === "string" ? value : "");

    // -------- Salary fallback (filter out noisy scraped values) --------
    const salaryMin =
      typeof metrics?.salaryMin === "number" && metrics.salaryMin > 1000
        ? metrics.salaryMin
        : null;

    const salaryMax =
      typeof metrics?.salaryMax === "number" && metrics.salaryMax > 1000
        ? metrics.salaryMax
        : null;

    // -------- Market Insights (normalized) --------
    const marketInsightsRaw = {
      trend: metrics?.trend,
      trendLabel: (metrics as any)?.trendLabel,
      demandTrend: (metrics as any)?.demandTrend,
      velocity: (metrics as any)?.velocity,
      demandLevel: (metrics as any)?.demandLevel,
      roles: (metrics as any)?.roles,
      activeRoles: metrics?.activeRoles,
      companies: (metrics as any)?.topCompanies,
      dominantStack: (metrics as any)?.dominantStack,
      dominantTech: (metrics as any)?.dominantTech,
    };

    const marketInsights = normalizeMarketInsights(marketInsightsRaw);

    // -------- Job Trends (normalized) --------
    const jobTrendsRaw = {
      trend: (metrics as any)?.trend30d ?? metrics?.trend,
      trend30d: (metrics as any)?.trend30d,
      trendLabel: (metrics as any)?.trendLabel30d,
      addedLast30Days: (metrics as any)?.addedLast30Days,
      jobsLast30d: (metrics as any)?.jobsLast30d,
    };

    const jobTrends = normalizeJobTrends(jobTrendsRaw);

    // -------- Title & summary fallback (tanpa role-base-info) --------
    const title =
      str((metrics as any)?.title) ||
      canonicalMeta?.label ||
      effectiveSlug.replace(/-/g, " ");

    const summary = str((metrics as any)?.summary) || "";

    // -------- Responsibilities fallback --------
    const responsibilities: string[] = arr((metrics as any)?.responsibilities);

    // -------- Related roles --------
    const relatedRoles =
      Array.isArray(metrics?.relatedRoles) && metrics.relatedRoles.length > 0
        ? metrics.relatedRoles.map((r: any) => ({
            title: str(r.title),
            slug: str(r.slug),
            match: typeof r.match === "number" ? r.match : 0,
          }))
        : [];

    // --- PHASE 31 BACKEND STABILIZATION ---
    // --- PHASE 33 METRICS ENGINE V2 ---
    let uiBlocks = null;
    let enrichedRow = null;

    if (canonicalMeta) {
      try {
        enrichedRow = await ensureRoleEnriched(effectiveSlug);

        // Phase 33: Load real-time metrics from Metrics Engine v2
        const realtimeMetrics = await fetchRoleMetrics(effectiveSlug);

        // Merge metrics into enriched row for UI Mapper
        if (realtimeMetrics && enrichedRow) {
          enrichedRow.activeJobsCount = realtimeMetrics.activeJobsCount;
          enrichedRow.jobsLast30Days = realtimeMetrics.jobsLast30Days;
          enrichedRow.dominantTech = realtimeMetrics.dominantTech;
          enrichedRow.trendLabel = realtimeMetrics.trendLabel;
        }

        // Phase 34 – Market Signals v1
        let marketSignals = null;

        if (enrichedRow && enrichedRow.activeJobsCount != null) {
          marketSignals = computeMarketSignals({
            activeRoles: (enrichedRow.activeJobsCount as number) ?? 0,
            jobsLast30d: (enrichedRow.jobsLast30Days as number) ?? 0,
            trendLabel: (enrichedRow.trendLabel as string) ?? undefined,
            dominantTech: (enrichedRow.dominantTech as string[] | string) ?? undefined,
          });
        }

        if (enrichedRow) {
          enrichedRow.marketSignals = marketSignals;
        }

        // UI Mapper ON for Phase 33
        uiBlocks = buildUIBlocksForRole({
          canonical: canonicalMeta,
          enriched: enrichedRow ?? null,
          slug: effectiveSlug,
        });
      } catch (err) {
        console.error("[PHASE33_METRICS_ERROR]", err);
      }
    }

    // Validation + autofill
    const validation = validateRoleData(enrichedRow, null);

    function pick<T>(val: T | null | undefined, fallback: T): T {
      return val ?? fallback;
    }

    const overview = pick(enrichedRow?.overview, "");
    const skills = pick(enrichedRow?.skills, arr(metrics?.topSkills));
    const quickfacts = pick(enrichedRow?.quickfacts, {});
    const quickfactsSalary = (quickfacts as { salary?: { min?: number; low?: number; max?: number; high?: number } })?.salary ?? null;
    const enrichedSalary = (enrichedRow as { salary?: { min?: number; low?: number; max?: number; high?: number } })?.salary ?? null;

    // Phase 36: Normalize salary with both min/max and low/high for compatibility
    const salaryMinValue = pick(
      (enrichedSalary?.min ??
        enrichedSalary?.low ??
        quickfactsSalary?.min ??
        quickfactsSalary?.low) as number | null | undefined,
      salaryMin
    );
    const salaryMaxValue = pick(
      (enrichedSalary?.max ??
        enrichedSalary?.high ??
        quickfactsSalary?.max ??
        quickfactsSalary?.high) as number | null | undefined,
      salaryMax
    );

    const salary = {
      min: salaryMinValue,
      max: salaryMaxValue,
      low: salaryMinValue,  // Alias for RoleSalaryBlock compatibility
      high: salaryMaxValue, // Alias for RoleSalaryBlock compatibility
    };

    const signals = pick(enrichedRow?.signals, []);

    console.log("[PHASE31_VALIDATION]", {
      slug: effectiveSlug,
      status: validation.status,
      missing: validation.missing,
    });

    return {
      title,
      summary,

      salary,

      techStack: arr(metrics?.techStack),
      skills,

      relatedRoles,

      marketInsights,
      jobTrends,

      responsibilities,

      // Phase 31 additions
      slug: effectiveSlug,
      canonical: canonicalMeta ?? undefined,
      uiBlocks,
      validation,
      overview,
      quickfacts,
      signals,
    };
  } catch (err) {
    console.warn("[getRoleInsightsData] fallback triggered:", err);

    // Try to get canonical metadata for fallback
    const normalizedSlug = slug.trim().toLowerCase().replace(/\s+/g, "-");
    const canonicalMeta = getCanonicalRoleMetadata(normalizedSlug);

    const fallbackMarketInsights: NormalizedMarketInsights = {
      trend: "stable",
      velocity: null,
      roles: 0,
      companies: [],
      dominantStack: [],
    };

    const fallbackJobTrends: NormalizedJobTrends = {
      trend: "stable",
      trendLabel: "Stable",
      addedLast30Days: 0,
    };

    return {
      title: canonicalMeta?.label || slug.replace(/-/g, " "),
      summary: "",
      salary: { min: null, max: null },
      techStack: [],
      skills: [],
      relatedRoles: [],
      marketInsights: fallbackMarketInsights,
      jobTrends: fallbackJobTrends,
      responsibilities: [],
    };
  }
}
