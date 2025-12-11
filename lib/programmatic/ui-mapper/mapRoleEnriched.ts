// lib/programmatic/ui-mapper/mapRoleEnriched.ts

export type MappedRoleData = {
  overview: {
    title: string | null;
    summary: string | null;
  } | null;
  skills: string[] | null;
  signals: {
    activity: string | null;
    openings: number | null;
    trend: string | null;
  } | null;
  quickfacts: {
    family: string | null;
    seniority: string | null;
    remoteLevel: string | null;
    category: string | null;
  } | null;
};

/**
 * Maps raw role_enriched data to clean UI-ready structure
 * Handles null/undefined safely and returns clean objects
 */
export function mapRoleEnriched(raw: Record<string, unknown> | null): MappedRoleData {
  if (!raw) {
    return {
      overview: { title: null, summary: null },
      skills: [],
      signals: {
        activity: null,
        openings: null,
        trend: null,
      },
      quickfacts: {
        family: null,
        seniority: null,
        remoteLevel: null,
        category: null,
      }
    };
  }

  const asString = (val: unknown): string | null =>
    typeof val === "string" ? val : null;

  const asNumber = (val: unknown): number | null =>
    typeof val === "number" ? val : null;

  return {
    overview: {
      title: asString(raw.title) || asString(raw.label) || null,
      summary: asString(raw.summary) || asString(raw.hero) || null,
    },

    skills: Array.isArray(raw.skills) && raw.skills.length > 0
      ? raw.skills.filter((s): s is string => typeof s === "string")
      : null,

    signals: {
      activity: asString(raw.market_activity) || asString(raw.activity_level) || null,
      openings: asNumber(raw.openings_global) || asNumber(raw.active_roles) || null,
      trend: asString(raw.trend_velocity) || asString(raw.trend) || null,
    },

    quickfacts: {
      family: asString(raw.family) || asString(raw.role_family) || null,
      seniority: asString(raw.seniority) || asString(raw.seniority_level) || null,
      remoteLevel: asString(raw.remote_level) || asString(raw.remote_status) || null,
      category: asString(raw.canonical_category) || asString(raw.category) || null,
    },
  };
}
