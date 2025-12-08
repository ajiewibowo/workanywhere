// lib/programmatic/data/insights-normalizer.ts
// MODE: server-only
// Normalizer untuk menyatukan bentuk data Insights → komponen UI

export type NormalizedMarketInsights = {
  trend: "up" | "down" | "stable";
  velocity: string | null;
  roles: number;
  companies: string[];
  dominantStack: string[];
};

export type NormalizedJobTrends = {
  trend: "up" | "down" | "stable";
  trendLabel: string;
  addedLast30Days: number;
};

export function normalizeMarketInsights(raw: any = {}): NormalizedMarketInsights {
  const trendRaw = raw.trend ?? raw.trendLabel ?? raw.demandTrend;

  const trend: "up" | "down" | "stable" =
    trendRaw === "up" || trendRaw === "down" ? trendRaw : "stable";

  const velocity: string | null =
    typeof raw.velocity === "string"
      ? raw.velocity
      : typeof raw.demandLevel === "string"
      ? raw.demandLevel
      : null;

  const roles =
    typeof raw.roles === "number"
      ? raw.roles
      : typeof raw.activeRoles === "number"
      ? raw.activeRoles
      : 0;

  const companies = Array.isArray(raw.companies) ? raw.companies : [];

  const dominantStack = Array.isArray(raw.dominantStack)
    ? raw.dominantStack
    : Array.isArray(raw.dominantTech)
    ? raw.dominantTech
    : [];

  return {
    trend,
    velocity,
    roles,
    companies,
    dominantStack,
  };
}

export function normalizeJobTrends(raw: any = {}): NormalizedJobTrends {
  // sumber possible:
  // - raw.trend30d / raw.trend
  // - raw.trendLabel
  // - raw.addedLast30Days / raw.jobsLast30d

  const trendRaw = raw.trend ?? raw.trend30d;

  const trend: "up" | "down" | "stable" =
    trendRaw === "up" || trendRaw === "down" ? trendRaw : "stable";

  const trendLabel: string =
    typeof raw.trendLabel === "string"
      ? raw.trendLabel
      : trend === "up"
      ? "Trending up"
      : trend === "down"
      ? "Trending down"
      : "Stable";

  const addedLast30Days: number =
    typeof raw.addedLast30Days === "number"
      ? raw.addedLast30Days
      : typeof raw.jobsLast30d === "number"
      ? raw.jobsLast30d
      : 0;

  return { trend, trendLabel, addedLast30Days };
}
