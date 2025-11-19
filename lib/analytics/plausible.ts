/**
 * Plausible Analytics API Integration
 * 
 * Fetches analytics data from self-hosted Plausible instance
 * for WorkAnywhere.pro insights dashboard.
 */

export type PlausiblePeriod = "24h" | "7d" | "30d";

export interface PlausibleTimeseriesPoint {
  date: string; // ISO-like string from Plausible ("2025-11-18 10:00" or "2025-11-18")
  value: number;
}

export interface PlausibleInsightsTimeseries {
  visitors: PlausibleTimeseriesPoint[];
  jobClicks: PlausibleTimeseriesPoint[];
}

export interface PlausibleInsightsSummary {
  range: {
    from: string; // ISO date
    to: string;   // ISO date
  };
  totals: {
    visitors: number;
    pageviews: number;
    jobClickUniques: number;
    jobClickCTR: number; // 0-1 (percentage as decimal)
  };
  topSources: Array<{
    source: string;
    visitors: number;
  }>;
  aiSources: Array<{
    source: string;
    visitors: number;
    percentage: number; // percentage of total visitors
  }>;
  topPages: Array<{
    path: string;
    visitors: number;
    pageviews: number;
    type: "job" | "outbound" | "knowledge" | "other";
  }>;
}

interface PlausibleAggregateResponse {
  results: {
    visitors?: { value: number };
    pageviews?: { value: number };
    events?: Array<{
      name: string;
      visitors?: number;
      pageviews?: number;
    }>;
  };
}

interface PlausibleBreakdownResponse {
  results: Array<{
    source: string;
    visitors: number;
    pageviews: number;
  }>;
}

interface PlausiblePagesResponse {
  results: Array<{
    page: string;
    visitors: number;
    pageviews: number;
  }>;
}

/**
 * Get Plausible API configuration from environment variables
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
 * Calculate date range based on period
 */
function getDateRange(period: PlausiblePeriod): { from: string; to: string } {
  const to = new Date();
  const from = new Date();
  
  switch (period) {
    case "24h":
      from.setDate(from.getDate() - 1);
      break;
    case "7d":
      from.setDate(from.getDate() - 6); // Total 7 days (including today)
      break;
    case "30d":
      from.setDate(from.getDate() - 29); // Total 30 days (including today)
      break;
  }

  return {
    from: from.toISOString().split("T")[0],
    to: to.toISOString().split("T")[0],
  };
}

/**
 * Fetch aggregate stats from Plausible API
 */
async function fetchAggregateStats(
  baseUrl: string,
  apiKey: string,
  siteId: string,
  dateRange: { from: string; to: string }
): Promise<PlausibleAggregateResponse> {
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

  return response.json();
}

/**
 * Fetch breakdown by source from Plausible API
 */
async function fetchSourcesBreakdown(
  baseUrl: string,
  apiKey: string,
  siteId: string,
  dateRange: { from: string; to: string }
): Promise<PlausibleBreakdownResponse> {
  const url = new URL(`${baseUrl}/api/v1/stats/breakdown`);
  url.searchParams.set("site_id", siteId);
  url.searchParams.set("period", "custom");
  url.searchParams.set("date", `${dateRange.from},${dateRange.to}`);
  url.searchParams.set("property", "visit:source");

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

  const data = await response.json();
  // Ensure results array exists
  return {
    results: Array.isArray(data.results) ? data.results : [],
  };
}

/**
 * Fetch top pages from Plausible API
 */
async function fetchTopPages(
  baseUrl: string,
  apiKey: string,
  siteId: string,
  dateRange: { from: string; to: string },
  limit: number = 10
): Promise<PlausiblePagesResponse> {
  const url = new URL(`${baseUrl}/api/v1/stats/breakdown`);
  url.searchParams.set("site_id", siteId);
  url.searchParams.set("period", "custom");
  url.searchParams.set("date", `${dateRange.from},${dateRange.to}`);
  url.searchParams.set("property", "event:page");
  url.searchParams.set("limit", limit.toString());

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

  const data = await response.json();
  // Ensure results array exists
  return {
    results: Array.isArray(data.results) ? data.results : [],
  };
}

/**
 * Fetch job click events (goal conversions)
 */
async function fetchJobClickEvents(
  baseUrl: string,
  apiKey: string,
  siteId: string,
  dateRange: { from: string; to: string }
): Promise<number> {
  try {
    // Try to get event breakdown for job_click goal
    const url = new URL(`${baseUrl}/api/v1/stats/breakdown`);
    url.searchParams.set("site_id", siteId);
    url.searchParams.set("period", "custom");
    url.searchParams.set("date", `${dateRange.from},${dateRange.to}`);
    url.searchParams.set("property", "event:name");
    url.searchParams.set("filters", JSON.stringify({ "event:name": "job_click" }));

    const response = await fetch(url.toString(), {
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
    });

    if (!response.ok) {
      // If goal doesn't exist or API returns error, return 0
      if (response.status === 404 || response.status === 400) {
        return 0;
      }
      // For other errors, try alternative approach
      return 0;
    }

    const data = await response.json();
    // Find job_click event and return unique visitors
    if (data.results && Array.isArray(data.results)) {
      const jobClickEvent = data.results.find(
        (item: { name?: string; visitors?: number }) => item.name === "job_click"
      );
      return jobClickEvent?.visitors || 0;
    }
    return 0;
  } catch (error) {
    // If fetching events fails, return 0 (goal might not be configured)
    return 0;
  }
}

/**
 * Determine page type based on path
 */
function getPageType(path: string): "job" | "outbound" | "knowledge" | "other" {
  if (path.startsWith("/jobs/")) {
    return "job";
  }
  if (path.startsWith("/out/")) {
    return "outbound";
  }
  if (path.startsWith("/knowledge-graph") || path.startsWith("/guides")) {
    return "knowledge";
  }
  return "other";
}

/**
 * Check if source is an AI referral source
 */
function isAISource(source: string): boolean {
  const normalized = source.toLowerCase();
  return (
    normalized.includes("chatgpt") ||
    normalized.includes("bing") ||
    normalized.includes("edge") ||
    normalized.includes("perplexity")
  );
}

/**
 * Normalize AI source name for display
 */
function normalizeAISource(source: string): string {
  const normalized = source.toLowerCase();
  if (normalized.includes("chatgpt")) return "chatgpt.com";
  if (normalized.includes("bing") || normalized.includes("edge")) return "Bing";
  if (normalized.includes("perplexity")) return "Perplexity";
  return source;
}

/**
 * Main function to fetch and aggregate Plausible insights
 */
export async function getPlausibleInsightsSummary(
  period: PlausiblePeriod = "7d"
): Promise<PlausibleInsightsSummary> {
  const { baseUrl, apiKey, siteId } = getPlausibleConfig();
  const dateRange = getDateRange(period);

  try {
    // Fetch all data in parallel
    const [aggregateData, sourcesData, pagesData, jobClickUniques] =
      await Promise.all([
        fetchAggregateStats(baseUrl, apiKey, siteId, dateRange),
        fetchSourcesBreakdown(baseUrl, apiKey, siteId, dateRange),
        fetchTopPages(baseUrl, apiKey, siteId, dateRange, 10),
        fetchJobClickEvents(baseUrl, apiKey, siteId, dateRange).catch(() => 0), // Fallback to 0 if goal doesn't exist
      ]);

    // Handle different possible response structures
    const totalVisitors =
      (typeof aggregateData.results?.visitors === 'object'
        ? aggregateData.results.visitors.value
        : aggregateData.results?.visitors) || 0;
    const totalPageviews =
      (typeof aggregateData.results?.pageviews === 'object'
        ? aggregateData.results.pageviews.value
        : aggregateData.results?.pageviews) || 0;
    const ctr = totalVisitors > 0 ? jobClickUniques / totalVisitors : 0;

    // Process top sources
    const topSources =
      (sourcesData.results || [])
        .map((item: any) => ({
          source: item.source || item.name || "Direct / None",
          visitors: item.visitors || 0,
        }))
        .sort((a, b) => b.visitors - a.visitors)
        .slice(0, 10);

    // Extract AI sources
    const aiSourcesMap = new Map<string, number>();
    (sourcesData.results || []).forEach((item: any) => {
      const source = item.source || item.name || "Direct / None";
      if (isAISource(source)) {
        const normalized = normalizeAISource(source);
        const current = aiSourcesMap.get(normalized) || 0;
        aiSourcesMap.set(normalized, current + (item.visitors || 0));
      }
    });

    const aiSources = Array.from(aiSourcesMap.entries())
      .map(([source, visitors]) => ({
        source,
        visitors,
        percentage: totalVisitors > 0 ? (visitors / totalVisitors) * 100 : 0,
      }))
      .sort((a, b) => b.visitors - a.visitors);

    // Process top pages
    const topPages = (pagesData.results || []).map((item: any) => ({
      path: item.page || item.name || "/",
      visitors: item.visitors || 0,
      pageviews: item.pageviews || 0,
      type: getPageType(item.page || item.name || "/"),
    }));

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
      topSources,
      aiSources,
      topPages,
    };
  } catch (error) {
    // Re-throw with more context
    if (error instanceof Error) {
      throw new Error(`Failed to fetch Plausible insights: ${error.message}`);
    }
    throw error;
  }
}

/**
 * Fetch timeseries data from Plausible API
 */
export async function getPlausibleInsightsTimeseries(
  period: PlausiblePeriod = "7d"
): Promise<PlausibleInsightsTimeseries> {
  const { baseUrl, apiKey, siteId } = getPlausibleConfig();

  const headers = {
    Authorization: `Bearer ${apiKey}`,
  };

  // Plausible timeseries API tidak mendukung period=24h atau interval=hour.
  // Untuk endpoint ini, kita map "24h" -> "day" (today) dan gunakan interval default (day).
  const timeseriesPeriod = period === "24h" ? "day" : period;

  // Visitors timeseries
  const visitorsParams = new URLSearchParams({
    site_id: siteId,
    period: timeseriesPeriod,
  });

  // Job clicks timeseries - using goal filter
  const jobClickParams = new URLSearchParams({
    site_id: siteId,
    period: timeseriesPeriod,
  });
  // Add goal filter for job_click event
  jobClickParams.set("filters", JSON.stringify({ "event:name": "job_click" }));

  try {
    const [visitorsRes, jobClicksRes] = await Promise.all([
      fetch(`${baseUrl}/api/v1/stats/timeseries?${visitorsParams.toString()}`, {
        headers,
        next: { revalidate: 60 },
      }),
      fetch(`${baseUrl}/api/v1/stats/timeseries?${jobClickParams.toString()}`, {
        headers,
        next: { revalidate: 60 },
      }),
    ]);

    if (!visitorsRes.ok) {
      console.warn(
        "Plausible visitors timeseries request failed",
        visitorsRes.status,
        visitorsRes.statusText
      );
    }
    if (!jobClicksRes.ok) {
      // Job clicks goal might not exist, that's okay
      if (jobClicksRes.status !== 404 && jobClicksRes.status !== 400) {
        console.warn(
          "Plausible job_click timeseries request failed",
          jobClicksRes.status,
          jobClicksRes.statusText
        );
      }
    }

    const visitorsJson = visitorsRes.ok ? await visitorsRes.json() : { results: [] };
    const jobClicksJson = jobClicksRes.ok ? await jobClicksRes.json() : { results: [] };

    // Process visitors timeseries
    const visitorsResults = Array.isArray(visitorsJson.results)
      ? visitorsJson.results
      : Array.isArray(visitorsJson)
      ? visitorsJson
      : [];

    const visitors: PlausibleTimeseriesPoint[] = visitorsResults.map((item: any) => ({
      date: item.date || item[0] || "",
      value: Number(item.visitors ?? item.value ?? 0),
    }));

    // Process job clicks timeseries
    const jobClicksResults = Array.isArray(jobClicksJson.results)
      ? jobClicksJson.results
      : Array.isArray(jobClicksJson)
      ? jobClicksJson
      : [];

    const jobClicks: PlausibleTimeseriesPoint[] = jobClicksResults.map((item: any) => ({
      date: item.date || item[0] || "",
      value: Number(
        item["job_click"] ??
          item.conversions ??
          item.visitors ??
          item.value ??
          0
      ),
    }));

    return {
      visitors,
      jobClicks,
    };
  } catch (error) {
    // Return empty arrays on error instead of throwing
    console.error("Error fetching Plausible timeseries:", error);
    return {
      visitors: [],
      jobClicks: [],
    };
  }
}

