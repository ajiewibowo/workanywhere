import { supabaseAdmin } from "@/lib/supabase/admin";
import { RoleMetrics } from "./role-metrics.types";
import { keywordClusters } from "../keyword-clusters";
import type { ProgrammaticRoleSlug } from "../types";

export async function aggregateRoleMetrics() {
  const roleMap: Record<string, RoleMetrics> = {};

  // Get all role slugs from keyword clusters
  const roleSlugs = Object.keys(keywordClusters) as ProgrammaticRoleSlug[];

  console.log(`[METRICS_ENGINE] Processing ${roleSlugs.length} roles...`);

  for (const slug of roleSlugs) {
    const keywords = keywordClusters[slug];
    if (!keywords || keywords.length === 0) continue;

    // Initialize role metrics
    roleMap[slug] = {
      slug,
      activeJobsCount: 0,
      jobsLast30Days: 0,
      dominantTech: null,
      trendLabel: "flat",
    };

    // Build OR query for keyword matching
    const keywordConditions = keywords
      .map((keyword) => `title.ilike.%${keyword}%`)
      .join(",");

    // Fetch all jobs matching this role's keywords
    const { data: jobs, error } = await supabaseAdmin
      .from("jobs")
      .select("id, created_at, skills")
      .not("company_id", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .or(keywordConditions)
      .limit(500);

    if (error) {
      console.error(`[METRICS_ENGINE] Error fetching jobs for ${slug}:`, error);
      continue;
    }

    if (!jobs || jobs.length === 0) {
      console.warn(`[METRICS_ENGINE] No jobs found for ${slug}`);
      continue;
    }

    // Track tech frequency
    const techFreq: Record<string, number> = {};

    for (const job of jobs) {
      // Active jobs count
      roleMap[slug].activeJobsCount++;

      // Jobs in last 30 days
      const days = (Date.now() - new Date(job.created_at).getTime()) / 86400000;
      if (days <= 30) {
        roleMap[slug].jobsLast30Days++;
      }

      // Track skills/tech frequency
      if (Array.isArray(job.skills)) {
        for (const skill of job.skills) {
          if (typeof skill === "string" && skill.length > 0) {
            techFreq[skill] = (techFreq[skill] || 0) + 1;
          }
        }
      }
    }

    // Determine dominant tech (most frequent)
    let maxCount = 0;
    let dominantTech = null;
    for (const [tech, count] of Object.entries(techFreq)) {
      if (count > maxCount) {
        maxCount = count;
        dominantTech = tech;
      }
    }
    roleMap[slug].dominantTech = dominantTech;

    // Calculate trend label
    const m = roleMap[slug];
    if (m.activeJobsCount > 0) {
      const ratio = m.jobsLast30Days / m.activeJobsCount;
      if (ratio > 0.6) m.trendLabel = "rising";
      else if (ratio < 0.2) m.trendLabel = "falling";
      else m.trendLabel = "flat";
    }

    console.log(`[METRICS_ENGINE] ${slug}:`, {
      active: m.activeJobsCount,
      last30d: m.jobsLast30Days,
      trend: m.trendLabel,
      tech: m.dominantTech,
    });
  }

  // Update role_enriched table with metrics
  const rows = Object.values(roleMap).filter((r) => r.activeJobsCount > 0);

  if (rows.length === 0) {
    console.warn("[METRICS_ENGINE] No metrics to save");
    return;
  }

  // Update each role in role_enriched table
  // Store metrics in the `slots` JSONB column under a `metrics` key
  let successCount = 0;
  let errorCount = 0;

  for (const metrics of rows) {
    // First, fetch existing row to preserve other data
    const { data: existing } = await supabaseAdmin
      .from("role_enriched")
      .select("slots")
      .eq("slug", metrics.slug)
      .maybeSingle();

    const existingSlots = existing?.slots || {};

    const { error } = await supabaseAdmin
      .from("role_enriched")
      .upsert(
        {
          slug: metrics.slug,
          slots: {
            ...existingSlots,
            metrics: {
              activeJobsCount: metrics.activeJobsCount,
              jobsLast30Days: metrics.jobsLast30Days,
              dominantTech: metrics.dominantTech,
              trendLabel: metrics.trendLabel,
              updated_at: new Date().toISOString(),
            },
          },
        },
        {
          onConflict: "slug",
        }
      );

    if (error) {
      console.error(`[METRICS_ENGINE] Error updating ${metrics.slug}:`, error.message);
      errorCount++;
    } else {
      successCount++;
    }
  }

  console.log(
    `[METRICS_ENGINE] ✓ Completed — ${successCount}/${rows.length} roles saved` +
      (errorCount > 0 ? ` (${errorCount} errors)` : "")
  );
}
