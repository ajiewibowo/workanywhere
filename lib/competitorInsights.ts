import { getSupabaseAdmin } from './supabase-client';
import { XMLParser } from 'fast-xml-parser';
import type { SupabaseClient } from '@supabase/supabase-js';

export const COMPETITOR_LABELS: Record<string, string> = {
  "workanywhere": "WorkAnywhere.pro",
  "remoteok": "RemoteOK",
  "remotive": "Remotive",
  "weworkremotely": "We Work Remotely",
  "himalayas": "Himalayas",
  "jobicy": "Jobicy",
  "flexjobs": "FlexJobs",
  "realworkfromanywhere": "Real Work From Anywhere",
  "ai-job-board-example": "AI Jobs Board (Example)",
};

export const WA_SITEMAPS = [
  "https://www.workanywhere.pro/sitemap.xml",
  "https://www.workanywhere.pro/sitemap-categories.xml",
  "https://www.workanywhere.pro/sitemap-remote-jobs.xml",
  "https://www.workanywhere.pro/sitemap-jobs.xml",
  "https://www.workanywhere.pro/sitemap-companies.xml",
  "https://www.workanywhere.pro/sitemap-guides.xml",
  "https://www.workanywhere.pro/sitemap-definitions.xml"
];

export interface CompetitorSummary {
  competitorSlug: string;
  competitorName: string;
  latestRunAt: string | null;
  latestTotalUrls: number | null;
  totalSchemaBlocks: number;
  jobPostingBlocks: number;
}

export interface SchemaSnapshot {
  id: string;
  competitor_slug: string;
  competitor_name: string;
  page_type: string;
  url: string;
  title: string;
  jsonld: any;
  captured_at: string;
}

/**
 * Fetch and parse WorkAnywhere.pro sitemaps
 */
async function fetchWASitemaps(): Promise<{
  urls: number;
  lastRun: string;
}> {
  let total = 0;
  const parser = new XMLParser({ ignoreAttributes: false });

  for (const url of WA_SITEMAPS) {
    try {
      const res = await fetch(url, { next: { revalidate: 60 } });
      const xml = await res.text();
      const xmlData = parser.parse(xml);

      const urlset = xmlData?.urlset?.url;

      if (Array.isArray(urlset)) {
        total += urlset.length;
      } else if (urlset) {
        total += 1;
      }
    } catch (err) {
      console.error("Failed WA sitemap:", url, err);
    }
  }

  return {
    urls: total,
    lastRun: new Date().toISOString()
  };
}

/**
 * Count active WorkAnywhere.pro jobs (for schema & job posting metrics)
 * Uses the same filters as the sitemap and job listings
 */
async function countWAJobs(supabase: SupabaseClient): Promise<number> {
  try {
    // Count jobs using the same filters as the main job feed:
    // - Must have a slug (published/indexed)
    // - Not a duplicate of an ATS job
    const { count, error } = await supabase
      .from("jobs")
      .select("id", { count: "exact", head: true })
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

    if (error) {
      console.error("[competitor-insights] Failed to count WA jobs:", error);
      return 0;
    }

    return count ?? 0;
  } catch (error) {
    console.error("[competitor-insights] Error counting WA jobs:", error);
    return 0;
  }
}

/**
 * Get summary statistics for each competitor
 */
export async function getCompetitorSummaries(): Promise<CompetitorSummary[]> {
  const supabase = getSupabaseAdmin();

  // Fetch WA data and competitor data in parallel
  const [waSitemaps, waJobCount, sitemapRunsResult, schemaSnapshotsResult] = await Promise.all([
    fetchWASitemaps(),
    countWAJobs(supabase),
    supabase
      .from('competitor_sitemaps_runs')
      .select('competitor_slug, competitor_name, run_at, urls_count'),
    supabase
      .from('competitor_schema_snapshots')
      .select('competitor_slug, competitor_name, jsonld'),
  ]);

  const { data: sitemapRuns, error: sitemapError } = sitemapRunsResult;
  const { data: schemaSnapshots, error: schemaError } = schemaSnapshotsResult;

  if (sitemapError) {
    console.error('Error fetching sitemap runs:', sitemapError);
    throw new Error('Failed to fetch sitemap runs');
  }

  if (schemaError) {
    console.error('Error fetching schema snapshots:', schemaError);
    throw new Error('Failed to fetch schema snapshots');
  }

  // Group sitemap runs by competitor and find the latest run
  const sitemapByCompetitor = new Map<string, {
    name: string;
    latestRunAt: string | null;
    totalUrls: number | null;
  }>();

  if (sitemapRuns && sitemapRuns.length > 0) {
    // Group runs by competitor_slug and run_at to get latest
    const runsByCompetitor = sitemapRuns.reduce((acc, run) => {
      if (!acc[run.competitor_slug]) {
        acc[run.competitor_slug] = [];
      }
      acc[run.competitor_slug].push(run);
      return acc;
    }, {} as Record<string, typeof sitemapRuns>);

    // For each competitor, find latest run and sum URLs
    for (const [slug, runs] of Object.entries(runsByCompetitor)) {
      // Sort by run_at descending to get latest
      const sortedRuns = runs.sort((a, b) =>
        new Date(b.run_at).getTime() - new Date(a.run_at).getTime()
      );

      const latestRunAt = sortedRuns[0].run_at;

      // Sum URLs for the latest run only
      const totalUrls = sortedRuns
        .filter(run => run.run_at === latestRunAt)
        .reduce((sum, run) => sum + (run.urls_count || 0), 0);

      sitemapByCompetitor.set(slug, {
        name: sortedRuns[0].competitor_name,
        latestRunAt,
        totalUrls,
      });
    }
  }

  // Count schema snapshots per competitor
  const schemaByCompetitor = new Map<string, {
    name: string;
    total: number;
    jobPostings: number;
  }>();

  if (schemaSnapshots && schemaSnapshots.length > 0) {
    for (const snapshot of schemaSnapshots) {
      const existing = schemaByCompetitor.get(snapshot.competitor_slug) || {
        name: snapshot.competitor_name,
        total: 0,
        jobPostings: 0,
      };

      existing.total++;

      // Check if this snapshot contains a JobPosting
      if (isJobPosting(snapshot.jsonld)) {
        existing.jobPostings++;
      }

      schemaByCompetitor.set(snapshot.competitor_slug, existing);
    }
  }

  // Combine data from both sources
  const allCompetitorSlugs = new Set([
    ...sitemapByCompetitor.keys(),
    ...schemaByCompetitor.keys(),
  ]);

  const summaries: CompetitorSummary[] = Array.from(allCompetitorSlugs).map(slug => {
    const sitemapData = sitemapByCompetitor.get(slug);
    const schemaData = schemaByCompetitor.get(slug);

    return {
      competitorSlug: slug,
      competitorName: sitemapData?.name || schemaData?.name || COMPETITOR_LABELS[slug] || slug,
      latestRunAt: sitemapData?.latestRunAt || null,
      latestTotalUrls: sitemapData?.totalUrls || null,
      totalSchemaBlocks: schemaData?.total || 0,
      jobPostingBlocks: schemaData?.jobPostings || 0,
    };
  });

  // Add WorkAnywhere.pro data (already fetched in parallel above)
  summaries.unshift({
    competitorSlug: "workanywhere",
    competitorName: "WorkAnywhere.pro",
    latestRunAt: waSitemaps.lastRun,
    latestTotalUrls: waSitemaps.urls,
    totalSchemaBlocks: waJobCount,      // Each job = 1 JobPosting schema block
    jobPostingBlocks: waJobCount,       // Same as totalSchemaBlocks
  });

  // Sort by competitor name, but keep WorkAnywhere.pro first
  const sortedSummaries = summaries.slice(1).sort((a, b) =>
    a.competitorName.localeCompare(b.competitorName)
  );

  return [summaries[0], ...sortedSummaries];
}

/**
 * Get recent schema snapshots
 */
export async function getRecentSchemaSnapshots(limit: number = 50): Promise<SchemaSnapshot[]> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from('competitor_schema_snapshots')
    .select('*')
    .order('captured_at', { ascending: false })
    .limit(limit);

  if (error) {
    console.error('Error fetching recent schema snapshots:', error);
    throw new Error('Failed to fetch recent schema snapshots');
  }

  return data || [];
}

/**
 * Helper function to check if jsonld contains JobPosting
 */
function isJobPosting(jsonld: any): boolean {
  if (!jsonld) return false;

  // Handle string @type
  if (jsonld['@type'] === 'JobPosting') return true;

  // Handle array @type
  if (Array.isArray(jsonld['@type'])) {
    return jsonld['@type'].includes('JobPosting');
  }

  // Handle nested arrays
  if (Array.isArray(jsonld)) {
    return jsonld.some(item => isJobPosting(item));
  }

  return false;
}

/**
 * Extract @type from jsonld
 */
export function extractSchemaType(jsonld: any): string {
  if (!jsonld) return 'Unknown';

  // Handle string @type
  if (typeof jsonld['@type'] === 'string') {
    return jsonld['@type'];
  }

  // Handle array @type
  if (Array.isArray(jsonld['@type'])) {
    if (jsonld['@type'].length === 1) {
      return jsonld['@type'][0];
    }
    return jsonld['@type'].join(', ');
  }

  // Handle nested arrays
  if (Array.isArray(jsonld)) {
    const types = jsonld
      .map(item => extractSchemaType(item))
      .filter(type => type !== 'Unknown');

    if (types.length === 0) return 'Unknown';
    if (types.length === 1) return types[0];
    return 'Multiple';
  }

  return 'Unknown';
}
