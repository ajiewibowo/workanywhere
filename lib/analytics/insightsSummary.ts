/**
 * Insights Summary Data Model & Helper
 * 
 * Centralized helper untuk generate insights summary dengan comparison period
 * untuk digunakan di dashboard dan Discord weekly digest.
 */

import {
  getPlausibleInsightsSummary,
  type PlausiblePeriod,
} from "./plausible";

export type InsightsPeriod = "24h" | "7d" | "30d";

export interface CoreMetrics {
  visitors: number;
  pageviews: number;
  jobClicks: number;
  ctr: number; // 0-1 (percentage as decimal)
}

export interface DeltaMetrics {
  visitorsChangePct: number; // +0.27 → +27% (as fraction)
  jobClicksChangePct: number;
  ctrChangePct: number;
}

export interface TopSource {
  name: string;
  visitors: number;
  changePct?: number;
}

export interface TopPage {
  url: string;
  title?: string | null;
  visitors: number;
  jobClicks?: number;
  type?: "job_detail" | "outbound" | "knowledge" | "other";
}

export interface AiReferrerSummary {
  totalVisitors: number;
  items: {
    source: string; // chatgpt.com, bing, perplexity, dll.
    visitors: number;
    sharePct: number;
  }[];
}

export interface InsightsSummary {
  period: InsightsPeriod;

  current: CoreMetrics;
  previous?: CoreMetrics; // periode pembanding

  deltas?: DeltaMetrics;

  topSources: TopSource[];
  aiReferrers: AiReferrerSummary;
  topPages: TopPage[];

  // optional meta untuk AI / summary text
  dominantSource?: string;
  bestPerformingPage?: TopPage;
}

/**
 * Calculate date range for previous period (for comparison)
 */
function getPreviousDateRange(period: InsightsPeriod): { from: string; to: string } {
  const to = new Date();
  const from = new Date();

  switch (period) {
    case "24h":
      // Previous 24h = 2 days ago to 1 day ago
      from.setDate(from.getDate() - 2);
      to.setDate(to.getDate() - 1);
      break;
    case "7d":
      // Previous 7d = 14 days ago to 7 days ago
      from.setDate(from.getDate() - 13); // Total 7 days
      to.setDate(to.getDate() - 7);
      break;
    case "30d":
      // Previous 30d = 60 days ago to 30 days ago
      from.setDate(from.getDate() - 59); // Total 30 days
      to.setDate(to.getDate() - 30);
      break;
  }

  return {
    from: from.toISOString().split("T")[0],
    to: to.toISOString().split("T")[0],
  };
}

/**
 * Calculate percentage change (as fraction)
 */
function calculateChangePct(current: number, previous: number): number {
  if (previous === 0) {
    return current > 0 ? 1 : 0; // 100% increase or no change
  }
  return (current - previous) / previous;
}

/**
 * Main function to get insights summary with comparison
 */
export async function getInsightsSummary(
  period: InsightsPeriod
): Promise<InsightsSummary> {
  // Fetch current period data
  const currentData = await getPlausibleInsightsSummary(period);

  // Fetch previous period data for comparison
  let previousData;
  try {
    // We need to manually fetch previous period using the same helper
    // but with custom date range
    const { baseUrl, apiKey, siteId } = getPlausibleConfig();
    const previousRange = getPreviousDateRange(period);
    previousData = await getPlausibleInsightsSummaryWithRange(
      baseUrl,
      apiKey,
      siteId,
      previousRange
    );
  } catch (error) {
    // If previous period fetch fails, continue without comparison
    console.warn("Failed to fetch previous period data:", error);
    previousData = null;
  }

  // Build current metrics
  const current: CoreMetrics = {
    visitors: currentData.totals.visitors,
    pageviews: currentData.totals.pageviews,
    jobClicks: currentData.totals.jobClickUniques,
    ctr: currentData.totals.jobClickCTR,
  };

  // Build previous metrics if available
  const previous: CoreMetrics | undefined = previousData
    ? {
        visitors: previousData.totals.visitors,
        pageviews: previousData.totals.pageviews,
        jobClicks: previousData.totals.jobClickUniques,
        ctr: previousData.totals.jobClickCTR,
      }
    : undefined;

  // Calculate deltas
  const deltas: DeltaMetrics | undefined = previous
    ? {
        visitorsChangePct: calculateChangePct(current.visitors, previous.visitors),
        jobClicksChangePct: calculateChangePct(
          current.jobClicks,
          previous.jobClicks
        ),
        ctrChangePct: calculateChangePct(current.ctr, previous.ctr),
      }
    : undefined;

  // Process top sources
  const topSources: TopSource[] = currentData.topSources.map((source) => ({
    name: source.source,
    visitors: source.visitors,
  }));

  // Process AI referrers
  const aiReferrers: AiReferrerSummary = {
    totalVisitors: currentData.aiSources.reduce(
      (sum, s) => sum + s.visitors,
      0
    ),
    items: currentData.aiSources.map((s) => ({
      source: s.source,
      visitors: s.visitors,
      sharePct: s.percentage / 100, // Convert to fraction
    })),
  };

  // Process top pages
  const topPages: TopPage[] = currentData.topPages.map((page) => ({
    url: page.path,
    visitors: page.visitors,
    type: page.type as "job_detail" | "outbound" | "knowledge" | "other",
  }));

  // Derive dominant source
  const dominantSource =
    topSources.length > 0 ? topSources[0].name : undefined;

  // Derive best performing page (combination of visitors and job clicks)
  // For now, we'll use visitors as primary metric since job clicks per page
  // might not be available in current data structure
  const bestPerformingPage =
    topPages.length > 0 ? topPages[0] : undefined;

  return {
    period,
    current,
    previous,
    deltas,
    topSources,
    aiReferrers,
    topPages,
    dominantSource,
    bestPerformingPage,
  };
}

/**
 * Helper to get Plausible config (reuse from plausible.ts pattern)
 */
function getPlausibleConfig() {
  const baseUrl = process.env.PLAUSIBLE_API_BASE_URL;
  const apiKey = process.env.PLAUSIBLE_API_KEY;
  const siteId = process.env.PLAUSIBLE_SITE_ID || "workanywhere.pro";

  if (!baseUrl || !apiKey) {
    throw new Error(
      "Missing Plausible configuration: PLAUSIBLE_API_BASE_URL and PLAUSIBLE_API_KEY are required"
    );
  }

  return { baseUrl, apiKey, siteId };
}

/**
 * Fetch Plausible insights summary with custom date range
 * (Internal helper for previous period comparison)
 */
async function getPlausibleInsightsSummaryWithRange(
  baseUrl: string,
  apiKey: string,
  siteId: string,
  dateRange: { from: string; to: string }
) {
  // Import the internal helpers from plausible.ts
  // We'll need to duplicate some logic here or refactor plausible.ts
  // For now, let's use the same fetch pattern
  
  const url = new URL(`${baseUrl}/api/v1/stats/aggregate`);
  url.searchParams.set("site_id", siteId);
  url.searchParams.set("period", "custom");
  url.searchParams.set("date", `${dateRange.from},${dateRange.to}`);
  url.searchParams.set("metrics", "visitors,pageviews,events");

  const response = await fetch(url.toString(), {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  if (!response.ok) {
    throw new Error(
      `Plausible API error: ${response.status} ${response.statusText}`
    );
  }

  const aggregateData = await response.json();

  // Fetch sources breakdown
  const sourcesUrl = new URL(`${baseUrl}/api/v1/stats/breakdown`);
  sourcesUrl.searchParams.set("site_id", siteId);
  sourcesUrl.searchParams.set("period", "custom");
  sourcesUrl.searchParams.set("date", `${dateRange.from},${dateRange.to}`);
  sourcesUrl.searchParams.set("property", "visit:source");

  const sourcesResponse = await fetch(sourcesUrl.toString(), {
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
  });

  const sourcesData = sourcesResponse.ok
    ? await sourcesResponse.json()
    : { results: [] };

  // Fetch job clicks
  const jobClickUrl = new URL(`${baseUrl}/api/v1/stats/breakdown`);
  jobClickUrl.searchParams.set("site_id", siteId);
  jobClickUrl.searchParams.set("period", "custom");
  jobClickUrl.searchParams.set("date", `${dateRange.from},${dateRange.to}`);
  jobClickUrl.searchParams.set("property", "event:name");
  jobClickUrl.searchParams.set(
    "filters",
    JSON.stringify({ "event:name": "job_click" })
  );

  let jobClickUniques = 0;
  try {
    const jobClickResponse = await fetch(jobClickUrl.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (jobClickResponse.ok) {
      const jobClickData = await jobClickResponse.json();
      if (jobClickData.results && Array.isArray(jobClickData.results)) {
        const jobClickEvent = jobClickData.results.find(
          (item: { name?: string; visitors?: number }) =>
            item.name === "job_click"
        );
        jobClickUniques = jobClickEvent?.visitors || 0;
      }
    }
  } catch {
    // Ignore errors for job clicks
  }

  const totalVisitors =
    (typeof aggregateData.results?.visitors === "object"
      ? aggregateData.results.visitors.value
      : aggregateData.results?.visitors) || 0;
  const totalPageviews =
    (typeof aggregateData.results?.pageviews === "object"
      ? aggregateData.results.pageviews.value
      : aggregateData.results?.pageviews) || 0;
  const ctr = totalVisitors > 0 ? jobClickUniques / totalVisitors : 0;

  return {
    range: {
      from: dateRange.from,
      to: dateRange.to,
    },
    totals: {
      visitors: totalVisitors,
      pageviews: totalPageviews,
      jobClickUniques,
      jobClickCTR: ctr,
    },
    topSources: (sourcesData.results || [])
      .map((item: any) => ({
        source: item.source || item.name || "Direct / None",
        visitors: item.visitors || 0,
      }))
      .sort((a: any, b: any) => b.visitors - a.visitors)
      .slice(0, 10),
    aiSources: [],
    topPages: [],
  };
}

