import { createServerAdminClient } from "@/lib/supabase/server-admin";
import { subDays } from "date-fns";

/**
 * Apply the canonical "open job" filter used throughout the codebase.
 * This excludes duplicate jobs and optionally filters by date.
 */
function applyOpenJobFilter<T extends { or: (filter: string) => T }>(
  query: T,
  includeOlder = true
): T {
  // Always exclude duplicates (same logic as lib/jobs.ts)
  let filtered = query.or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

  // Optionally filter out old jobs (same logic as lib/jobs.ts)
  // Note: This uses a separate .or() call which Supabase will AND together
  if (!includeOlder) {
    const now = new Date();
    const cutoffAggregator = subDays(now, 90); // 3 months for aggregator jobs
    const cutoffAts = subDays(now, 180); // 6 months for ATS jobs

    // Apply date filter as a separate OR condition
    filtered = filtered.or(
      [
        `is_ats.eq.true,source_posted_at.gte.${cutoffAts.toISOString()}`,
        `is_ats.eq.true,posted_at.gte.${cutoffAts.toISOString()}`,
        `is_ats.eq.false,source_posted_at.gte.${cutoffAggregator.toISOString()}`,
        `is_ats.eq.false,posted_at.gte.${cutoffAggregator.toISOString()}`,
      ].join(",")
    ) as T;
  }

  return filtered;
}

/**
 * Map job title to role category (same logic as lib/companies/recalcCompanyInsights.ts)
 */
function mapTitleToRoleCategory(title: string): string {
  const t = title.toLowerCase();

  // Engineering
  if (
    t.includes("engineer") ||
    t.includes("developer") ||
    t.includes("programmer") ||
    t.includes("architect") ||
    t.includes("devops") ||
    t.includes("sre") ||
    t.includes("backend") ||
    t.includes("frontend") ||
    t.includes("full stack") ||
    t.includes("fullstack") ||
    t.includes("software")
  ) {
    return "Engineering";
  }

  // Product & Design
  if (
    t.includes("product manager") ||
    t.includes("product designer") ||
    t.includes("ux designer") ||
    t.includes("ui designer") ||
    t.includes("designer") ||
    t.includes("product owner")
  ) {
    return "Product & Design";
  }

  // Sales & Customer Success
  if (
    t.includes("sales") ||
    t.includes("account executive") ||
    t.includes("account manager") ||
    t.includes("customer success") ||
    t.includes("customer support") ||
    t.includes("support") ||
    t.includes("csr") ||
    t.includes("sdr") ||
    t.includes("bdr")
  ) {
    return "Sales & Customer Success";
  }

  // Marketing
  if (
    t.includes("marketing") ||
    t.includes("growth") ||
    t.includes("seo") ||
    t.includes("content") ||
    t.includes("social media") ||
    t.includes("community")
  ) {
    return "Marketing";
  }

  // Data & AI
  if (
    t.includes("data scientist") ||
    t.includes("data engineer") ||
    t.includes("data analyst") ||
    t.includes("machine learning") ||
    t.includes("ml engineer") ||
    t.includes("ai engineer") ||
    t.includes("analyst")
  ) {
    return "Data & AI";
  }

  // Operations & Finance
  if (
    t.includes("operations") ||
    t.includes("ops") ||
    t.includes("finance") ||
    t.includes("accounting") ||
    t.includes("hr") ||
    t.includes("human resources") ||
    t.includes("recruiter") ||
    t.includes("people")
  ) {
    return "Operations & Finance";
  }

  // Default to engineering if unclear
  return "Engineering";
}

/**
 * Get the effective posted date for a job (posted_at or source_posted_at fallback)
 */
function getEffectivePostedDate(job: { posted_at: string | null; source_posted_at: string | null }): string | null {
  return job.posted_at || job.source_posted_at || null;
}

export async function getGlobalJobStats() {
  const supabase = createServerAdminClient();

  // Total open jobs: exclude duplicates, include all dates
  const totalOpenQuery = applyOpenJobFilter(
    supabase.from("jobs").select("*", { count: "exact", head: true }),
    true // includeOlder = true
  );

  // New jobs (7d): exclude duplicates, filter by date
  const now = new Date();
  const from7d = subDays(now, 7).toISOString();
  const from30d = subDays(now, 30).toISOString();

  // For date filtering, we need to check both posted_at and source_posted_at
  // Build base query with duplicate filter, then add date filter
  const new7dBaseQuery = supabase
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");
  
  // Apply date filter: either posted_at OR source_posted_at >= cutoff
  const new7dQuery = new7dBaseQuery.or(`posted_at.gte.${from7d},source_posted_at.gte.${from7d}`);

  const new30dBaseQuery = supabase
    .from("jobs")
    .select("*", { count: "exact", head: true })
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");
  
  const new30dQuery = new30dBaseQuery.or(`posted_at.gte.${from30d},source_posted_at.gte.${from30d}`);

  // Companies hiring: exclude duplicates, include all dates
  const companiesHiringQuery = applyOpenJobFilter(
    supabase.from("jobs").select("company_id"),
    true
  );

  const [{ count: totalOpen }, { count: new7d }, { count: new30d }, { data: companiesHiring }] =
    await Promise.all([
      totalOpenQuery,
      new7dQuery,
      new30dQuery,
      companiesHiringQuery,
    ]);

  return {
    totalOpen: totalOpen ?? 0,
    new7d: new7d ?? 0,
    new30d: new30d ?? 0,
    companiesHiring: companiesHiring ? new Set(companiesHiring.map((j: any) => j.company_id).filter(Boolean)).size : 0,
  };
}

export async function getJobsTimeSeries(days = 30, roleCategory?: string) {
  const supabase = createServerAdminClient();

  const from = subDays(new Date(), days).toISOString();

  // If roleCategory filter is provided, use JS aggregation (skip RPC)
  if (roleCategory) {
    const { data: rows } = await applyOpenJobFilter(
      supabase
        .from("jobs")
        .select("title, posted_at, source_posted_at"),
      true
    );

    const counter: Record<string, number> = {};

    rows?.forEach((r: any) => {
      const dateStr = getEffectivePostedDate(r);
      if (!dateStr) return;
      
      const day = dateStr.slice(0, 10);
      if (day < from.slice(0, 10)) return;

      const category = mapTitleToRoleCategory(r.title || "");
      if (category !== roleCategory) return;

      counter[day] = (counter[day] || 0) + 1;
    });

    return Object.entries(counter)
      .map(([day, count]) => ({ day, count }))
      .sort((a, b) => a.day.localeCompare(b.day));
  }

  // Try RPC first if no roleCategory filter
  const { data, error } = await supabase
    .rpc("jobs_timeseries", { from_date: from });

  // If rpc not available, fallback to JS query
  if (error || !data) {
    const { data: rows } = await applyOpenJobFilter(
      supabase
        .from("jobs")
        .select("posted_at, source_posted_at"),
      true
    );

    const counter: Record<string, number> = {};

    rows?.forEach((r: any) => {
      const dateStr = getEffectivePostedDate(r);
      if (!dateStr) return;
      
      const day = dateStr.slice(0, 10);
      if (day >= from.slice(0, 10)) {
        counter[day] = (counter[day] || 0) + 1;
      }
    });

    return Object.entries(counter)
      .map(([day, count]) => ({ day, count }))
      .sort((a, b) => a.day.localeCompare(b.day));
  }

  return data;
}

export async function getRoleMix() {
  const supabase = createServerAdminClient();

  const { data } = await applyOpenJobFilter(
    supabase.from("jobs").select("title"),
    true
  );

  if (!data) return [];

  const count: Record<string, number> = {};

  data.forEach((row: any) => {
    const category = mapTitleToRoleCategory(row.title || "");
    count[category] = (count[category] || 0) + 1;
  });

  return Object.entries(count)
    .map(([family, value]) => ({ family, value }))
    .sort((a, b) => b.value - a.value);
}

export async function getTopSkills(limit = 50) {
  const supabase = createServerAdminClient();

  const { data } = await applyOpenJobFilter(
    supabase.from("jobs").select("skills"),
    true
  );

  if (!data) return [];

  const counter: Record<string, number> = {};

  data.forEach((row: any) => {
    const list: string[] = row.skills || [];
    list.forEach((s: string) => {
      if (s && s.trim()) {
        counter[s.trim()] = (counter[s.trim()] || 0) + 1;
      }
    });
  });

  return Object.entries(counter)
    .map(([skill, count]) => ({ skill, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

/**
 * Map location string to region (same logic as lib/companies/recalcCompanyInsights.ts)
 */
function mapLocationToRegion(location: string): string {
  const loc = location.toLowerCase().trim();

  // Global/Worldwide
  if (
    loc.includes("worldwide") ||
    loc.includes("global") ||
    loc.includes("anywhere") ||
    loc.includes("international")
  ) {
    return "Global";
  }

  // North America
  if (
    loc.includes("united states") ||
    loc.includes("usa") ||
    loc.includes("us-only") ||
    loc.includes("us only") ||
    loc === "us" ||
    loc.includes("canada") ||
    loc.includes("mexico")
  ) {
    return "North America";
  }

  // Europe
  if (
    loc.includes("united kingdom") ||
    loc.includes("uk") ||
    loc.includes("germany") ||
    loc.includes("france") ||
    loc.includes("spain") ||
    loc.includes("italy") ||
    loc.includes("netherlands") ||
    loc.includes("poland") ||
    loc.includes("portugal") ||
    loc.includes("sweden") ||
    loc.includes("norway") ||
    loc.includes("denmark") ||
    loc.includes("finland") ||
    loc.includes("ireland") ||
    loc.includes("europe")
  ) {
    return "Europe";
  }

  // APAC
  if (
    loc.includes("singapore") ||
    loc.includes("australia") ||
    loc.includes("new zealand") ||
    loc.includes("japan") ||
    loc.includes("south korea") ||
    loc.includes("india") ||
    loc.includes("indonesia") ||
    loc.includes("malaysia") ||
    loc.includes("thailand") ||
    loc.includes("vietnam") ||
    loc.includes("philippines") ||
    loc.includes("china") ||
    loc.includes("hong kong") ||
    loc.includes("taiwan") ||
    loc.includes("apac") ||
    loc.includes("asia")
  ) {
    return "APAC";
  }

  // Latin America
  if (
    loc.includes("brazil") ||
    loc.includes("argentina") ||
    loc.includes("chile") ||
    loc.includes("colombia") ||
    loc.includes("latin america")
  ) {
    return "Latin America";
  }

  // Africa
  if (
    loc.includes("south africa") ||
    loc.includes("nigeria") ||
    loc.includes("kenya") ||
    loc.includes("egypt")
  ) {
    return "Africa";
  }

  // Middle East
  if (
    loc.includes("uae") ||
    loc.includes("united arab emirates") ||
    loc.includes("saudi arabia") ||
    loc.includes("qatar") ||
    loc.includes("israel")
  ) {
    return "Middle East";
  }

  // If no specific region found but contains "remote", assume global
  if (loc.includes("remote")) {
    return "Global";
  }

  return "Unknown";
}

export type RegionBreakdownRow = {
  region: string;
  openJobs: number;
  newJobs30d: number;
};

export async function getRegionBreakdown(): Promise<RegionBreakdownRow[]> {
  const supabase = createServerAdminClient();
  const now = new Date();
  const from30d = subDays(now, 30).toISOString();
  const nowIso = now.toISOString();

  const { data, error } = await applyOpenJobFilter(
    supabase.from("jobs").select("location, posted_at, source_posted_at"),
    true
  );

  if (error || !data) return [];

  const byRegion: Record<string, { open: number; new30: number }> = {};

  for (const row of data as any[]) {
    const location: string = row.location || "";
    const region = mapLocationToRegion(location);

    const dateStr: string | null =
      row.posted_at ?? row.source_posted_at ?? null;

    if (!byRegion[region]) {
      byRegion[region] = { open: 0, new30: 0 };
    }

    byRegion[region].open += 1;

    if (dateStr && dateStr >= from30d && dateStr <= nowIso) {
      byRegion[region].new30 += 1;
    }
  }

  return Object.entries(byRegion)
    .map(([region, counts]) => ({
      region,
      openJobs: counts.open,
      newJobs30d: counts.new30,
    }))
    .sort((a, b) => b.openJobs - a.openJobs);
}

export type SourceBreakdownRow = {
  source: string;
  openJobs: number;
  newJobs30d: number;
};

export async function getSourceBreakdown(): Promise<SourceBreakdownRow[]> {
  const supabase = createServerAdminClient();
  const now = new Date();
  const from30d = subDays(now, 30).toISOString();
  const nowIso = now.toISOString();

  const { data, error } = await applyOpenJobFilter(
    supabase.from("jobs").select("source, posted_at, source_posted_at"),
    true
  );

  if (error || !data) return [];

  const bySource: Record<string, { open: number; new30: number }> = {};

  for (const row of data as any[]) {
    const source: string = row.source || "Unknown";

    const dateStr: string | null =
      row.posted_at ?? row.source_posted_at ?? null;

    if (!bySource[source]) {
      bySource[source] = { open: 0, new30: 0 };
    }

    bySource[source].open += 1;

    if (dateStr && dateStr >= from30d && dateStr <= nowIso) {
      bySource[source].new30 += 1;
    }
  }

  return Object.entries(bySource)
    .map(([source, counts]) => ({
      source,
      openJobs: counts.open,
      newJobs30d: counts.new30,
    }))
    .sort((a, b) => b.openJobs - a.openJobs);
}