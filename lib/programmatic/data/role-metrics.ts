// lib/programmatic/data/role-metrics.ts

import { createServerClient } from "@/lib/supabase/server";
import { keywordClusters } from "../keyword-clusters";
import { getRoleSalary } from "./salary-static";
import { getRoleTrend } from "../utils/get-role-trend";
import { getMarketInsights } from "../utils/get-market-insights";
import { getCanonicalRoleJobAliases } from "./canonical-role-job-aliases";
import { ProgrammaticRoleSlug } from "../types";
import { subDays } from "date-fns";
import { getRoleMetricsFromRegistry } from "./role-metrics-registry";

export type RoleMetrics = {
  salaryLow: number | null;
  salaryMedian: number | null;
  salaryHigh: number | null;
  activeRoles: number;
  jobsLast30d: number;
  dominantTech: string[];
  topSkills: string[];
  seniority: "Entry" | "Mid" | "Senior";
  remoteStatus: string; // ex: "Fully Remote"
  trendLabel: "Trending up" | "Stable" | "Declining";
};

/**
 * Extract salary from job salary field (can be string or number)
 */
function extractSalaryValue(salary: any): number | null {
  if (typeof salary === "number") {
    return salary;
  }
  if (typeof salary === "string") {
    // Try to extract number from string like "$80,000 - $120,000" or "$80k"
    const cleaned = salary.replace(/[$,]/g, "");
    const numbers = cleaned.match(/\d+/g);
    if (numbers && numbers.length > 0) {
      const firstNum = parseInt(numbers[0], 10);
      // If it's a "k" format, multiply by 1000
      if (cleaned.toLowerCase().includes("k") && firstNum < 1000) {
        return firstNum * 1000;
      }
      return firstNum;
    }
  }
  return null;
}

/**
 * Calculate salary statistics from job salaries
 */
function calculateSalaryStats(salaries: number[]): {
  low: number | null;
  median: number | null;
  high: number | null;
} {
  if (salaries.length === 0) {
    return { low: null, median: null, high: null };
  }

  const sorted = [...salaries].sort((a, b) => a - b);
  const low = sorted[0];
  const high = sorted[sorted.length - 1];

  // Calculate median
  let median: number;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    median = (sorted[mid - 1] + sorted[mid]) / 2;
  } else {
    median = sorted[mid];
  }

  return { low, median, high };
}

/**
 * Sanitize salary data - filter out absurd/noisy values
 */
function sanitizeSalary(
  low: number | null,
  median: number | null,
  high: number | null
): { low: number | null; median: number | null; high: number | null } {
  // Jika tidak ada data atau <= 0 → invalid
  if (!low || !high || low <= 0 || high <= 0) {
    console.warn("[ROLE_METRICS][SALARY_INVALID] non-positive", { low, median, high });
    return { low: null, median: null, high: null };
  }

  // Hard guard sangat kasar untuk yearly salary (boleh di-tweak):
  // - Jika low < 1000 atau high < 1000 → kemungkinan hourly/daily → treat unknown
  if (low < 1000 || high < 1000) {
    console.warn("[ROLE_METRICS][SALARY_DROPPED_LOW]", { low, median, high });
    return { low: null, median: null, high: null };
  }

  // Jika high < low → invalid
  if (high < low) {
    console.warn("[ROLE_METRICS][SALARY_SWAPPED]", { low, median, high });
    return { low: null, median: null, high: null };
  }

  return { low, median, high };
}

/**
 * Infer seniority from salary range
 */
function inferSeniority(salaryLow: number | null): "Entry" | "Mid" | "Senior" {
  if (!salaryLow) {
    return "Mid";
  }
  if (salaryLow >= 80000) {
    return "Senior";
  }
  if (salaryLow >= 50000) {
    return "Mid";
  }
  return "Entry";
}

/**
 * Derive trend label from jobsLast30d and trend direction
 */
function deriveTrendLabel(
  jobsLast30d: number,
  trendDirection?: "up" | "down" | "flat"
): "Trending up" | "Stable" | "Declining" {
  if (trendDirection === "up") {
    return "Trending up";
  }
  if (trendDirection === "down") {
    return "Declining";
  }
  // If no trend direction, use threshold based on jobsLast30d
  if (jobsLast30d >= 20) {
    return "Trending up";
  }
  if (jobsLast30d < 5) {
    return "Declining";
  }
  return "Stable";
}

/**
 * Get role metrics for a given role slug
 * Aggregates salary, active roles, job trends, tech stack, and metadata
 *
 * PHASE 12 UPDATE: Uses static registry as baseline to ensure Quick Facts rendering
 */
export async function getRoleMetrics(slug: string): Promise<RoleMetrics> {
  try {
    // STEP 0: Load static registry data as baseline (ensures ≥3 fields for Quick Facts)
    const registryData = getRoleMetricsFromRegistry(slug);

    let keywords = keywordClusters[slug as ProgrammaticRoleSlug];

    // STEP 5: Fallback to canonical role aliases if keywordClusters is empty
    if (!keywords || keywords.length === 0) {
      const aliases = getCanonicalRoleJobAliases(slug);
      if (aliases.length > 0) {
        keywords = aliases;
      } else {
        // Fallback to static data (registry + salary)
        const staticSalary = getRoleSalary(slug);
        return {
          salaryLow: staticSalary?.min ?? null,
          salaryMedian: null,
          salaryHigh: staticSalary?.max ?? null,
          activeRoles: registryData?.activeRoles ?? 0,
          jobsLast30d: registryData?.jobsLast30d ?? 0,
          dominantTech: registryData?.dominantTech ?? [],
          topSkills: registryData?.dominantTech?.slice(0, 3) ?? [],
          seniority: registryData?.seniority ?? inferSeniority(staticSalary?.min ?? null),
          remoteStatus: registryData?.remoteStatus ?? "Fully Remote",
          trendLabel: "Stable",
        };
      }
    }

    const supabase = createServerClient();

    // Build OR query for keyword matching
    const keywordConditions = keywords
      .map((keyword) => `title.ilike.%${keyword}%`)
      .join(",");

    // Fetch jobs matching keywords (for salary and active roles)
    const { data: jobRows, error } = await supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        salary,
        skills,
        posted_at,
        source_posted_at,
        remote_type
      `
      )
      .not("company_id", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .or(keywordConditions)
      .limit(200);

    if (error) {
      console.error(`[getRoleMetrics] Error for ${slug}:`, error);
      // Fallback to static data (registry + salary)
      const staticSalary = getRoleSalary(slug);
      return {
        salaryLow: staticSalary?.min ?? null,
        salaryMedian: null,
        salaryHigh: staticSalary?.max ?? null,
        activeRoles: registryData?.activeRoles ?? 0,
        jobsLast30d: registryData?.jobsLast30d ?? 0,
        dominantTech: registryData?.dominantTech ?? [],
        topSkills: registryData?.dominantTech?.slice(0, 3) ?? [],
        seniority: registryData?.seniority ?? inferSeniority(staticSalary?.min ?? null),
        remoteStatus: registryData?.remoteStatus ?? "Fully Remote",
        trendLabel: "Stable",
      };
    }

    const jobs = jobRows || [];

    // 1. Calculate salary statistics from job salaries
    const salaries = jobs
      .map((job) => extractSalaryValue(job.salary))
      .filter((s): s is number => s !== null);
    const salaryStats = calculateSalaryStats(salaries);

    // Fallback to static salary if no job salaries found
    let salaryLow = salaryStats.low;
    let salaryHigh = salaryStats.high;
    let salaryMedian = salaryStats.median;

    if (!salaryLow || !salaryHigh) {
      const staticSalary = getRoleSalary(slug);
      if (staticSalary) {
        salaryLow = salaryLow ?? staticSalary.min;
        salaryHigh = salaryHigh ?? staticSalary.max;
        // Estimate median as midpoint if not available
        if (!salaryMedian && salaryLow && salaryHigh) {
          salaryMedian = Math.round((salaryLow + salaryHigh) / 2);
        }
      }
    }

    // 2. Count active roles (total jobs)
    const activeRoles = jobs.length;

    // 3. Count jobs in last 30 days
    const thirtyDaysAgo = subDays(new Date(), 30).toISOString();
    const jobsLast30d = jobs.filter((job) => {
      const postedAt = job.posted_at || job.source_posted_at;
      if (!postedAt) return false;
      return new Date(postedAt) >= new Date(thirtyDaysAgo);
    }).length;

    // 4. Extract dominant tech stack from job skills
    const techCountMap = new Map<string, number>();
    for (const job of jobs) {
      if (!job.skills || !Array.isArray(job.skills)) continue;
      for (const skill of job.skills) {
        if (typeof skill === "string" && skill.trim()) {
          const normalized = skill.trim();
          techCountMap.set(normalized, (techCountMap.get(normalized) || 0) + 1);
        }
      }
    }

    const dominantTech = Array.from(techCountMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([tech]) => tech);

    const topSkills = dominantTech.slice(0, 3);

    // 5. Infer seniority from salary (or use registry fallback)
    const seniority = inferSeniority(salaryLow) || registryData?.seniority || "Mid";

    // 6. Determine remote status (most jobs are remote)
    const remoteStatus = registryData?.remoteStatus || "Fully Remote";

    // 7. Get trend direction and derive trend label
    const trendData = await getRoleTrend(slug as ProgrammaticRoleSlug);
    const trendLabel = deriveTrendLabel(jobsLast30d, trendData.trendDirection);

    // 8. Sanitize salary data before returning
    const sanitized = sanitizeSalary(salaryLow, salaryMedian, salaryHigh);
    salaryLow = sanitized.low;
    salaryMedian = sanitized.median;
    salaryHigh = sanitized.high;

    // 9. Merge with registry data (prefer live data, fallback to registry)
    const metrics: RoleMetrics = {
      salaryLow,
      salaryMedian,
      salaryHigh,
      activeRoles: activeRoles > 0 ? activeRoles : (registryData?.activeRoles ?? 0),
      jobsLast30d: jobsLast30d > 0 ? jobsLast30d : (registryData?.jobsLast30d ?? 0),
      dominantTech: dominantTech.length >= 3 ? dominantTech : (registryData?.dominantTech ?? []),
      topSkills: topSkills.length >= 3 ? topSkills : (registryData?.dominantTech?.slice(0, 3) ?? []),
      seniority,
      remoteStatus,
      trendLabel,
    };

    console.log("[ROLE_METRICS]", slug, metrics);

    return metrics;
  } catch (error) {
    console.error(`[getRoleMetrics] Error for ${slug}:`, error);
    // Fallback to static data (registry + salary)
    const registryData = getRoleMetricsFromRegistry(slug);
    const staticSalary = getRoleSalary(slug);
    const fallbackLow = staticSalary?.min ?? null;
    const fallbackHigh = staticSalary?.max ?? null;
    const fallbackMedian = null;

    // Sanitize fallback salary too
    const sanitized = sanitizeSalary(fallbackLow, fallbackMedian, fallbackHigh);

    return {
      salaryLow: sanitized.low,
      salaryMedian: sanitized.median,
      salaryHigh: sanitized.high,
      activeRoles: registryData?.activeRoles ?? 0,
      jobsLast30d: registryData?.jobsLast30d ?? 0,
      dominantTech: registryData?.dominantTech ?? [],
      topSkills: registryData?.dominantTech?.slice(0, 3) ?? [],
      seniority: registryData?.seniority ?? inferSeniority(sanitized.low),
      remoteStatus: registryData?.remoteStatus ?? "Fully Remote",
      trendLabel: "Stable",
    };
  }
}
