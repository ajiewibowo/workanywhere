import { supabaseAdmin } from "@/lib/supabase/admin";
import { RoleMetrics } from "./role-metrics.types";

export async function fetchRoleMetrics(slug: string): Promise<RoleMetrics | null> {
  const { data, error } = await supabaseAdmin
    .from("role_enriched")
    .select("slug, slots")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    console.warn("[METRICS_ENGINE] metrics not found for", slug);
    return null;
  }

  // Extract metrics from slots JSONB
  const metricsData = data.slots?.metrics;

  if (!metricsData) {
    return null;
  }

  // Transform to RoleMetrics format
  return {
    slug: data.slug,
    activeJobsCount: metricsData.activeJobsCount ?? 0,
    jobsLast30Days: metricsData.jobsLast30Days ?? 0,
    dominantTech: metricsData.dominantTech ?? null,
    trendLabel: metricsData.trendLabel ?? "flat",
  } as RoleMetrics;
}
