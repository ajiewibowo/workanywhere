// lib/programmatic/metrics/marketSignals.ts

export type MarketSignalTrend = 'Rising' | 'Stable' | 'Declining';

export type MarketSignalDemandTag = 'Niche' | 'Low' | 'Moderate' | 'Strong';

export interface MarketSignals {
  demandLabel: string; // e.g. "Moderate demand"
  demandTag: MarketSignalDemandTag; // e.g. "Moderate"
  activeRolesLabel: string; // e.g. "200 open roles"
  jobsLast30DaysLabel: string; // e.g. "1,000 roles added in the last 30 days"
  trendLabel: MarketSignalTrend; // normalized label
  trendDescription: string; // short 1-line interpretation
  dominantTechSummary?: string; // e.g. "Python · AWS · Kubernetes · TypeScript · React"
}

export function computeMarketSignals(params: {
  activeRoles: number;
  jobsLast30d: number;
  trendLabel?: string | null;
  dominantTech?: string[] | string | null;
}): MarketSignals {
  const { activeRoles, jobsLast30d, trendLabel, dominantTech } = params;

  // --- Demand (based on active roles) ---
  let demandTag: MarketSignalDemandTag;
  if (activeRoles === 0) {
    demandTag = 'Niche';
  } else if (activeRoles < 50) {
    demandTag = 'Low';
  } else if (activeRoles < 150) {
    demandTag = 'Moderate';
  } else {
    demandTag = 'Strong';
  }

  const demandLabel =
    demandTag === 'Niche'
      ? 'Niche demand'
      : demandTag === 'Low'
      ? 'Lower demand'
      : demandTag === 'Moderate'
      ? 'Moderate demand'
      : 'Healthy demand';

  // --- Trend ---
  const trendRaw = (trendLabel ?? '').toLowerCase();

  let normalizedTrend: MarketSignalTrend;
  if (trendRaw === 'rising') {
    normalizedTrend = 'Rising';
  } else if (trendRaw === 'falling' || trendRaw === 'declining') {
    normalizedTrend = 'Declining';
  } else {
    normalizedTrend = 'Stable';
  }

  const trendDescription =
    normalizedTrend === 'Rising'
      ? 'Growing hiring activity in the last 30 days.'
      : normalizedTrend === 'Declining'
      ? 'Hiring has cooled compared to recent months.'
      : 'Steady demand without major swings.';

  // --- Dominant tech summary ---
  const techArray = Array.isArray(dominantTech)
    ? dominantTech
    : dominantTech
    ? [dominantTech]
    : [];

  const dominantTechSummary = techArray.length
    ? techArray.slice(0, 4).join(' · ')
    : undefined;

  // --- Labels for counts ---
  const activeRolesLabel =
    activeRoles === 0 ? 'No open roles right now' : `${activeRoles} open roles`;

  const jobsLast30DaysLabel =
    jobsLast30d === 0
      ? 'No new roles added in the last 30 days'
      : `${jobsLast30d.toLocaleString()} roles added in the last 30 days`;

  return {
    demandLabel,
    demandTag,
    activeRolesLabel,
    jobsLast30DaysLabel,
    trendLabel: normalizedTrend,
    trendDescription,
    dominantTechSummary,
  };
}
