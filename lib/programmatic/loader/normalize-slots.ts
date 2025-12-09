// lib/programmatic/loader/normalize-slots.ts
// MODE: SERVER-ONLY
// Single Source of Truth untuk semua SEO block shapes

export type NormalizedSlots = {
  faq: { q: string; a: string }[];
  marketSignals: string | null;
  skillInsights: string | null;
  longForm: string | null;
  relatedRoles: string[];
};

/**
 * Normalize raw slots data from DB into consistent shape.
 * Handles camelCase/snake_case, applies fallbacks, ensures type safety.
 *
 * @param raw - Raw data from DB (slots column or entire row)
 * @returns Normalized slots with consistent shape and guaranteed types
 */
export function normalizeSlots(raw: unknown): NormalizedSlots {
  if (!raw || typeof raw !== "object") {
    return {
      faq: [],
      marketSignals: null,
      skillInsights: null,
      longForm: null,
      relatedRoles: [],
    };
  }

  // Extract from slots property if exists, otherwise use raw
  const rawObj = raw as Record<string, unknown>;
  const source = (rawObj.slots ?? rawObj) as Record<string, unknown>;

  // ===== 1. FAQ Normalization =====
  const faqRaw = source.faq ?? [];
  const faq: Array<{ q: string; a: string }> = Array.isArray(faqRaw)
    ? faqRaw
        .map((item: unknown) => {
          const itemObj = item as Record<string, unknown>;
          const q = itemObj.q ?? itemObj.question ?? "";
          const a = itemObj.a ?? itemObj.answer ?? "";
          return {
            q: String(q).trim(),
            a: String(a).trim(),
          };
        })
        .filter((f) => f.q && f.a)
    : [];

  // ===== 2. Market Signals Normalization =====
  const marketSignalsRaw =
    source.marketSignals ??
    source.market_signals ??
    source.marketSignal ??
    null;

  let marketSignals: string | null = null;
  if (Array.isArray(marketSignalsRaw) && marketSignalsRaw.length > 0) {
    const parts = marketSignalsRaw
      .filter((s: unknown) => typeof s === "string" && s.trim().length > 0)
      .map((s: string) => s.trim());
    if (parts.length > 0) {
      marketSignals = parts.join("\n\n");
    }
  } else if (
    typeof marketSignalsRaw === "string" &&
    marketSignalsRaw.trim().length > 0
  ) {
    marketSignals = marketSignalsRaw.trim();
  }

  // ===== 3. Skill Insights Normalization =====
  const skillInsightsRaw =
    source.skillInsights ??
    source.skill_insights ??
    source.skillsInsights ??
    null;

  let skillInsights: string | null = null;
  if (Array.isArray(skillInsightsRaw) && skillInsightsRaw.length > 0) {
    const parts = skillInsightsRaw
      .filter((s: unknown) => typeof s === "string" && s.trim().length > 0)
      .map((s: string) => s.trim());
    if (parts.length > 0) {
      skillInsights = parts.join("\n\n");
    }
  } else if (
    skillInsightsRaw &&
    typeof skillInsightsRaw === "object" &&
    !Array.isArray(skillInsightsRaw)
  ) {
    const si = skillInsightsRaw as Record<string, unknown>;
    if (typeof si.summary === "string" && si.summary.trim().length > 0) {
      skillInsights = si.summary.trim();
    }
  } else if (
    typeof skillInsightsRaw === "string" &&
    skillInsightsRaw.trim().length > 0
  ) {
    skillInsights = skillInsightsRaw.trim();
  }

  // ===== 4. Long Form Content Normalization =====
  const longFormRaw =
    source.longForm ??
    source.long_form ??
    source.longform ??
    rawObj.longForm ??
    rawObj.long_form ??
    null;

  const longForm =
    typeof longFormRaw === "string" && longFormRaw.trim().length > 0
      ? longFormRaw.trim()
      : null;

  // ===== 5. Related Roles Normalization =====
  const relatedRolesRaw =
    source.relatedRoles ??
    source.related_roles ??
    source.related ??
    [];

  const relatedRoles: string[] = Array.isArray(relatedRolesRaw)
    ? relatedRolesRaw
        .filter((r: unknown) => typeof r === "string" && r.trim().length > 0)
        .map((r: string) => r.trim())
        .slice(0, 8) // Limit to 8 related roles
    : [];

  return {
    faq,
    marketSignals,
    skillInsights,
    longForm,
    relatedRoles,
  };
}
