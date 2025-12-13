import { createServerClient } from "@/lib/supabase/server";
import { keywordClusters } from "../keyword-clusters";
import { ProgrammaticRoleSlug } from "../types";
import { getCanonicalRoleJobAliases } from "../data/canonical-role-job-aliases";

export interface RoleTrendData {
  points: { date: string; count: number }[];
  total30d: number;
  trendDirection: "up" | "down" | "flat";
}

/**
 * Get 30-day job trend data for a programmatic role
 * Returns daily job counts, total, and trend direction
 * Server-only utility
 */
export async function getRoleTrend(
  roleSlug: ProgrammaticRoleSlug
): Promise<RoleTrendData> {
  try {
    let keywords = keywordClusters[roleSlug];
    
    // STEP 5: Fallback to canonical role aliases if keywordClusters is empty
    if (!keywords || keywords.length === 0) {
      const aliases = getCanonicalRoleJobAliases(roleSlug);
      if (aliases.length > 0) {
        keywords = aliases;
      } else {
        return { points: [], total30d: 0, trendDirection: "flat" };
      }
    }

    const supabase = createServerClient();

    // Calculate date 30 days ago
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const dateThreshold = thirtyDaysAgo.toISOString();

    // Build OR query for keyword matching
    const keywordConditions = keywords
      .map((keyword) => `title.ilike.%${keyword}%`)
      .join(",");

    // Fetch jobs created in last 30 days matching keywords
    const { data: jobRows, error } = await supabase
      .from("jobs")
      .select("id, created_at")
      .gte("created_at", dateThreshold)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .or(keywordConditions)
      .order("created_at", { ascending: true });

    if (error) {
      console.error(`[getRoleTrend] Error for ${roleSlug}:`, error);
      return { points: [], total30d: 0, trendDirection: "flat" };
    }

    if (!jobRows || jobRows.length < 5) {
      // Not enough data for meaningful trends
      return { points: [], total30d: jobRows?.length || 0, trendDirection: "flat" };
    }

    const total30d = jobRows.length;

    // Create daily buckets for last 30 days
    const dailyBuckets = new Map<string, number>();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Initialize all 30 days with 0 count
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateKey = date.toISOString().split("T")[0];
      dailyBuckets.set(dateKey, 0);
    }

    // Count jobs per day
    for (const job of jobRows) {
      const jobDate = new Date(job.created_at);
      const dateKey = jobDate.toISOString().split("T")[0];

      if (dailyBuckets.has(dateKey)) {
        dailyBuckets.set(dateKey, dailyBuckets.get(dateKey)! + 1);
      }
    }

    // Convert to sorted array of points
    const points = Array.from(dailyBuckets.entries())
      .map(([date, count]) => ({ date, count }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Calculate trend direction (first 7 days vs last 7 days)
    const firstWeekSum = points.slice(0, 7).reduce((sum, p) => sum + p.count, 0);
    const lastWeekSum = points.slice(-7).reduce((sum, p) => sum + p.count, 0);

    let trendDirection: "up" | "down" | "flat";

    if (firstWeekSum === 0 && lastWeekSum === 0) {
      trendDirection = "flat";
    } else if (firstWeekSum === 0) {
      trendDirection = "up";
    } else {
      const percentChange = ((lastWeekSum - firstWeekSum) / firstWeekSum) * 100;

      if (Math.abs(percentChange) < 5) {
        trendDirection = "flat";
      } else if (percentChange > 0) {
        trendDirection = "up";
      } else {
        trendDirection = "down";
      }
    }

    return {
      points,
      total30d,
      trendDirection,
    };
  } catch (error) {
    console.error(`[getRoleTrend] Error for ${roleSlug}:`, error);
    return { points: [], total30d: 0, trendDirection: "flat" };
  }
}
