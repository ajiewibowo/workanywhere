import type { SupabaseClient } from "@supabase/supabase-js";

type RemoteLevel = "remote_first" | "remote_friendly" | "hybrid" | "office_first" | "unknown";

type HiringRegion =
  | "north_america"
  | "europe"
  | "apac"
  | "latin_america"
  | "africa"
  | "middle_east"
  | "global";

type RoleMixItem = {
  key: string;
  label: string;
  percent: number;
  count: number;
};

type JobRow = {
  id: string;
  title: string;
  location: string;
  remote_type: string | null;
  posted_at: string;
  source_posted_at: string | null;
  skills: string[] | null;
  is_ats: boolean;
};

type CompanyInsightsPayload = {
  company_id: string;
  remote_level: RemoteLevel;
  hiring_regions: string[];
  core_timezones: string | null;
  role_mix: RoleMixItem[];
  skills_snapshot: string[];
  last_job_posted_at: string | null;
  recent_job_count_7d: number;
  recent_job_count_30d: number;
  hiring_status: "active" | "steady" | "quiet" | "paused" | "unknown";
  total_open_positions: number;
  updated_at: string;
};

export type RecalcResult = {
  ok: boolean;
  companyId: string;
  jobCount: number;
  insights: CompanyInsightsPayload | null;
  reason?: string;
};

/**
 * Derive remote level from jobs based on remote_type distribution
 */
function deriveRemoteLevel(jobs: JobRow[]): RemoteLevel {
  if (jobs.length === 0) return "unknown";

  const remoteTypeCounts = new Map<string, number>();
  for (const job of jobs) {
    const remoteType = (job.remote_type || "").toLowerCase().trim();
    if (remoteType) {
      remoteTypeCounts.set(remoteType, (remoteTypeCounts.get(remoteType) || 0) + 1);
    }
  }

  const total = jobs.length;
  const fullyRemote =
    (remoteTypeCounts.get("remote") || 0) +
    (remoteTypeCounts.get("global") || 0) +
    (remoteTypeCounts.get("worldwide") || 0) +
    (remoteTypeCounts.get("anywhere") || 0);
  const hybrid = remoteTypeCounts.get("hybrid") || 0;
  const onsite = remoteTypeCounts.get("onsite") || 0;

  // Check if location contains "remote" (fallback heuristic)
  const locationRemoteCount = jobs.filter((j) =>
    j.location.toLowerCase().includes("remote")
  ).length;

  const effectiveRemoteCount = Math.max(fullyRemote, locationRemoteCount);
  const remotePercent = (effectiveRemoteCount / total) * 100;

  if (remotePercent >= 70) {
    return "remote_first";
  } else if (hybrid > 0 && effectiveRemoteCount > 0) {
    return "remote_friendly";
  } else if (hybrid > 0) {
    return "hybrid";
  } else if (onsite > total * 0.7) {
    return "office_first";
  } else if (effectiveRemoteCount > 0) {
    return "remote_friendly";
  }

  return "unknown";
}

/**
 * Map country/region strings to hiring regions
 */
function mapLocationToRegion(location: string): HiringRegion[] {
  const loc = location.toLowerCase().trim();
  const regions: Set<HiringRegion> = new Set();

  // Global/Worldwide
  if (
    loc.includes("worldwide") ||
    loc.includes("global") ||
    loc.includes("anywhere") ||
    loc.includes("international")
  ) {
    regions.add("global");
    return Array.from(regions);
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
    regions.add("north_america");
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
    regions.add("europe");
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
    regions.add("apac");
  }

  // Latin America
  if (
    loc.includes("brazil") ||
    loc.includes("argentina") ||
    loc.includes("chile") ||
    loc.includes("colombia") ||
    loc.includes("mexico") ||
    loc.includes("latin america")
  ) {
    regions.add("latin_america");
  }

  // Africa
  if (
    loc.includes("south africa") ||
    loc.includes("nigeria") ||
    loc.includes("kenya") ||
    loc.includes("egypt")
  ) {
    regions.add("africa");
  }

  // Middle East
  if (
    loc.includes("uae") ||
    loc.includes("united arab emirates") ||
    loc.includes("saudi arabia") ||
    loc.includes("qatar") ||
    loc.includes("israel")
  ) {
    regions.add("middle_east");
  }

  // If no specific region found but contains "remote", assume global
  if (regions.size === 0 && loc.includes("remote")) {
    regions.add("global");
  }

  return Array.from(regions);
}

/**
 * Derive hiring regions from jobs
 */
function deriveHiringRegions(jobs: JobRow[]): HiringRegion[] {
  const allRegions = new Set<HiringRegion>();

  for (const job of jobs) {
    const regions = mapLocationToRegion(job.location);
    regions.forEach((r) => allRegions.add(r));
  }

  return Array.from(allRegions);
}

/**
 * Derive core timezones string from regions
 */
function deriveCoreTimezones(regions: HiringRegion[]): string | null {
  if (regions.length === 0) return null;
  if (regions.includes("global")) return "Multiple timezones";

  const hasNorthAmerica = regions.includes("north_america");
  const hasEurope = regions.includes("europe");
  const hasApac = regions.includes("apac");
  const hasLatinAmerica = regions.includes("latin_america");
  const hasAfrica = regions.includes("africa");
  const hasMiddleEast = regions.includes("middle_east");

  if (hasNorthAmerica && hasEurope && hasApac) {
    return "UTC-8 to UTC+9";
  } else if (hasNorthAmerica && hasEurope) {
    return "UTC-8 to UTC+2";
  } else if (hasEurope && hasApac) {
    return "UTC+0 to UTC+9";
  } else if (hasNorthAmerica && hasApac) {
    return "UTC-8 to UTC+9";
  } else if (hasNorthAmerica) {
    return "UTC-8 to UTC-5";
  } else if (hasEurope) {
    return "UTC+0 to UTC+2";
  } else if (hasApac) {
    return "UTC+5 to UTC+9";
  } else if (hasLatinAmerica) {
    return "UTC-6 to UTC-3";
  } else if (hasMiddleEast) {
    return "UTC+2 to UTC+4";
  } else if (hasAfrica) {
    return "UTC+0 to UTC+3";
  }

  return "Multiple timezones";
}

/**
 * Map job title to role category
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
    return "engineering";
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
    return "product";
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
    return "sales_cs";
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
    return "marketing";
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
    return "data_ai";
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
    return "ops_finance";
  }

  // Default to engineering if unclear
  return "engineering";
}

/**
 * Derive role mix from jobs
 */
function deriveRoleMix(jobs: JobRow[]): RoleMixItem[] {
  const roleCounts = new Map<string, number>();

  for (const job of jobs) {
    const category = mapTitleToRoleCategory(job.title);
    roleCounts.set(category, (roleCounts.get(category) || 0) + 1);
  }

  const total = jobs.length;
  if (total === 0) return [];

  const roleLabels: Record<string, string> = {
    engineering: "Engineering",
    product: "Product & Design",
    sales_cs: "Sales & Customer Success",
    marketing: "Marketing",
    data_ai: "Data & AI",
    ops_finance: "Operations & Finance",
  };

  const items: RoleMixItem[] = [];
  for (const [key, count] of roleCounts.entries()) {
    const percent = Math.round((count / total) * 100);
    items.push({
      key,
      label: roleLabels[key] || key,
      percent,
      count,
    });
  }

  // Sort by count descending
  items.sort((a, b) => b.count - a.count);

  // Normalize percentages to sum to ~100
  const totalPercent = items.reduce((sum, item) => sum + item.percent, 0);
  if (totalPercent !== 100 && items.length > 0) {
    const diff = 100 - totalPercent;
    items[0].percent += diff;
  }

  return items;
}

/**
 * Derive skills snapshot from jobs
 */
function deriveSkillsSnapshot(jobs: JobRow[], maxSkills = 20): string[] {
  const skillCounts = new Map<string, number>();

  for (const job of jobs) {
    if (job.skills && Array.isArray(job.skills)) {
      for (const skill of job.skills) {
        if (typeof skill === "string") {
          const normalized = skill.toLowerCase().trim();
          if (normalized && normalized.length > 1) {
            skillCounts.set(normalized, (skillCounts.get(normalized) || 0) + 1);
          }
        }
      }
    }
  }

  // Sort by frequency descending
  const sorted = Array.from(skillCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, maxSkills)
    .map(([skill]) => skill);

  return sorted;
}

/**
 * Derive hiring activity metrics
 */
function deriveHiringActivity(jobs: JobRow[]): {
  lastJobPostedAt: string | null;
  recent7d: number;
  recent30d: number;
  hiringStatus: "active" | "steady" | "quiet" | "paused" | "unknown";
} {
  if (jobs.length === 0) {
    return {
      lastJobPostedAt: null,
      recent7d: 0,
      recent30d: 0,
      hiringStatus: "unknown",
    };
  }

  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  let lastJobPostedAt: string | null = null;
  let recent7d = 0;
  let recent30d = 0;

  for (const job of jobs) {
    // Use source_posted_at if available, otherwise posted_at
    const postedAtStr = job.source_posted_at || job.posted_at;
    if (!postedAtStr) continue;

    const postedAt = new Date(postedAtStr);
    if (isNaN(postedAt.getTime())) continue;

    // Track most recent
    if (!lastJobPostedAt || postedAt > new Date(lastJobPostedAt)) {
      lastJobPostedAt = postedAtStr;
    }

    // Count recent
    if (postedAt >= sevenDaysAgo) {
      recent7d++;
    }
    if (postedAt >= thirtyDaysAgo) {
      recent30d++;
    }
  }

  // Determine hiring status
  let hiringStatus: "active" | "steady" | "quiet" | "paused" | "unknown";
  if (recent30d >= 10) {
    hiringStatus = "active";
  } else if (recent30d >= 3) {
    hiringStatus = "steady";
  } else if (recent30d >= 1) {
    hiringStatus = "quiet";
  } else if (jobs.length > 0) {
    hiringStatus = "paused";
  } else {
    hiringStatus = "unknown";
  }

  return {
    lastJobPostedAt,
    recent7d,
    recent30d,
    hiringStatus,
  };
}

/**
 * Recalculate company insights from jobs
 */
export async function recalcCompanyInsights(
  supabase: SupabaseClient,
  companyId: string
): Promise<RecalcResult> {
  try {
    // Fetch all jobs for this company
    // Use same logic as recalc-open-positions: get all jobs with company_id
    const { data: jobs, error } = await supabase
      .from("jobs")
      .select("id, title, location, remote_type, posted_at, source_posted_at, skills, is_ats")
      .eq("company_id", companyId)
      .not("company_id", "is", null);

    if (error) {
      return {
        ok: false,
        companyId,
        jobCount: 0,
        insights: null,
        reason: `Failed to fetch jobs: ${error.message}`,
      };
    }

    const jobRows: JobRow[] = (jobs || []) as JobRow[];

    // If no jobs, return early
    if (jobRows.length === 0) {
      return {
        ok: true,
        companyId,
        jobCount: 0,
        insights: null,
        reason: "No jobs found for company",
      };
    }

    // Derive all insights
    const remoteLevel = deriveRemoteLevel(jobRows);
    const hiringRegions = deriveHiringRegions(jobRows);
    const coreTimezones = deriveCoreTimezones(hiringRegions);
    const roleMix = deriveRoleMix(jobRows);
    const skillsSnapshot = deriveSkillsSnapshot(jobRows);
    const hiringActivity = deriveHiringActivity(jobRows);

    // Build payload
    const payload: CompanyInsightsPayload = {
      company_id: companyId,
      remote_level: remoteLevel,
      hiring_regions: hiringRegions,
      core_timezones: coreTimezones,
      role_mix: roleMix,
      skills_snapshot: skillsSnapshot,
      last_job_posted_at: hiringActivity.lastJobPostedAt,
      recent_job_count_7d: hiringActivity.recent7d,
      recent_job_count_30d: hiringActivity.recent30d,
      hiring_status: hiringActivity.hiringStatus,
      total_open_positions: jobRows.length,
      updated_at: new Date().toISOString(),
    };

    // Upsert into company_insights
    const { error: upsertError } = await supabase
      .from("company_insights")
      .upsert(payload, {
        onConflict: "company_id",
      });

    if (upsertError) {
      return {
        ok: false,
        companyId,
        jobCount: jobRows.length,
        insights: null,
        reason: `Failed to upsert insights: ${upsertError.message}`,
      };
    }

    return {
      ok: true,
      companyId,
      jobCount: jobRows.length,
      insights: payload,
    };
  } catch (error: any) {
    return {
      ok: false,
      companyId,
      jobCount: 0,
      insights: null,
      reason: `Unexpected error: ${error?.message || String(error)}`,
    };
  }
}

