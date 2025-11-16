import type {
  RegionBreakdownRow,
  SourceBreakdownRow,
} from "./jobs";

type GlobalStats = {
  totalOpen: number;
  new7d: number;
  new30d: number;
  companiesHiring: number;
};

type TimePoint = { day: string; count: number };
type RolePoint = { family: string; value: number };

type SummaryInput = {
  global: GlobalStats;
  timeseries: TimePoint[];
  roleMix: RolePoint[];
  regions: RegionBreakdownRow[];
  sources: SourceBreakdownRow[];
  rangeDays: number;
};

function formatDateEN(isoDate: string | undefined): string {
  if (!isoDate) return "recent days";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "recent days";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function rangeLabel(rangeDays: number): string {
  if (rangeDays === 7) return "last 7 days";
  if (rangeDays === 30) return "last 30 days";
  if (rangeDays === 90) return "last 90 days";
  return `last ${rangeDays} days`;
}

export function buildJobIntelSummaryText(input: SummaryInput): string {
  const { global, timeseries, roleMix, regions, sources, rangeDays } = input;
  const { totalOpen, companiesHiring } = global;

  const totalNewInRange = timeseries.reduce(
    (sum, p) => sum + (p.count ?? 0),
    0
  );

  // peak day from timeseries
  let peak = timeseries[0] ?? null;
  for (const p of timeseries) {
    if (!peak || p.count > peak.count) peak = p;
  }

  const peakDate = formatDateEN(peak?.day);
  const peakCount = peak?.count ?? 0;

  // top role
  const topRole = roleMix[0];
  const topRoleName =
    topRole?.family ?? "Engineering and tech-adjacent roles";
  const topRoleCount = topRole?.value ?? 0;

  // top region
  const topRegion = regions[0];
  const topRegionName = topRegion?.region ?? "Global";
  const topRegionOpen = topRegion?.openJobs ?? 0;

  // top source
  const topSource = sources[0];
  const topSourceName =
    topSource?.source ?? "our ATS and direct feeds";
  const topSourceOpen = topSource?.openJobs ?? 0;

  const label = rangeLabel(rangeDays);

  const paragraphs: string[] = [];

  paragraphs.push(
    `Over the ${label}, WorkAnywhere.pro indexed ${totalNewInRange.toLocaleString()} new remote jobs from ${companiesHiring.toLocaleString()} hiring companies. The job board currently lists ${totalOpen.toLocaleString()} open roles, with the busiest day on ${peakDate} when ${peakCount.toLocaleString()} new jobs were added.`
  );

  paragraphs.push(
    `${topRoleName} is currently the hottest area, with around ${topRoleCount.toLocaleString()} open roles live on the platform.`
  );

  paragraphs.push(
    `${topRegionName} leads by hiring volume, with approximately ${topRegionOpen.toLocaleString()} open positions targeting that region.`
  );

  paragraphs.push(
    `On the supply side, ${topSourceName} is the strongest source right now, contributing roughly ${topSourceOpen.toLocaleString()} open jobs to the marketplace.`
  );

  paragraphs.push(
    `These trends make the ${label} a strong period for remote hiring, especially for candidates in ${topRegionName} with ${topRoleName.toLowerCase()} experience.`
  );

  return paragraphs.join("\n\n");
}

export function buildLinkedInPostText(input: SummaryInput): string {
  const { global, timeseries, roleMix, regions, sources, rangeDays } = input;
  const { totalOpen, companiesHiring } = global;

  const totalNewInRange = timeseries.reduce(
    (sum, p) => sum + (p.count ?? 0),
    0
  );

  let peak = timeseries[0] ?? null;
  for (const p of timeseries) {
    if (!peak || p.count > peak.count) peak = p;
  }

  const peakDate = formatDateEN(peak?.day);
  const peakCount = peak?.count ?? 0;

  const topRole = roleMix[0];
  const topRoleName =
    topRole?.family ?? "Engineering and tech-adjacent roles";
  const topRoleCount = topRole?.value ?? 0;

  const topRegion = regions[0];
  const topRegionName = topRegion?.region ?? "Global";
  const topRegionOpen = topRegion?.openJobs ?? 0;

  const topSource = sources[0];
  const topSourceName =
    topSource?.source ?? "our ATS and direct feeds";
  const topSourceOpen = topSource?.openJobs ?? 0;

  const label = rangeLabel(rangeDays);

  const lines: string[] = [];

  lines.push(
    `Quick remote hiring snapshot from WorkAnywhere.pro (${label}):`
  );
  lines.push(
    `• ${totalNewInRange.toLocaleString()} new remote jobs indexed from ${companiesHiring.toLocaleString()} companies`
  );
  lines.push(
    `• ${totalOpen.toLocaleString()} open roles currently live on the platform`
  );
  lines.push(
    `• Busiest day: ${peakDate} (${peakCount.toLocaleString()} new jobs added)`
  );
  lines.push(
    `• Hottest area: ${topRoleName} (~${topRoleCount.toLocaleString()} open roles)`
  );
  lines.push(
    `• Top hiring region: ${topRegionName} (~${topRegionOpen.toLocaleString()} open roles)`
  );
  lines.push(
    `• Strongest source: ${topSourceName} (~${topSourceOpen.toLocaleString()} open roles)`
  );

  lines.push("");
  lines.push(
    `If you're hiring or looking for a remote role, explore more at https://www.workanywhere.pro.`
  );

  return lines.join("\n");
}

