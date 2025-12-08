// lib/programmatic/data/getRoleInsightsData.ts
// MODE: server-only

import { getRoleMetrics } from "./role-metrics";
import {
  normalizeMarketInsights,
  normalizeJobTrends,
  NormalizedMarketInsights,
  NormalizedJobTrends,
} from "./insights-normalizer";

export interface RoleInsightsData {
  title: string;
  summary: string;
  salary: {
    min: number | null;
    max: number | null;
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
}

export async function getRoleInsightsData(slug: string): Promise<RoleInsightsData> {
  try {
    const metrics: any = await getRoleMetrics(slug);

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
      str((metrics as any)?.title) || slug.replace(/-/g, " ");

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

    return {
      title,
      summary,

      salary: {
        min: salaryMin,
        max: salaryMax,
      },

      techStack: arr(metrics?.techStack),
      skills: arr(metrics?.topSkills),

      relatedRoles,

      marketInsights,
      jobTrends,

      responsibilities,
    };
  } catch (err) {
    console.warn("[getRoleInsightsData] fallback triggered:", err);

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
      title: slug.replace(/-/g, " "),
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
