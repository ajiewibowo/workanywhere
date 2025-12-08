// lib/roles/get-role-insights-data.ts

import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import { getRoleMetrics } from "@/lib/programmatic/data/role-metrics";
import { getRoleSalary } from "@/lib/programmatic/data/salary-static";
import { getQuickFactsForRole } from "@/lib/programmatic/data/role-quick-facts";
import { getRelatedRoles } from "@/lib/programmatic/graph/role-graph-builder";
import { getRoleSemantic } from "@/lib/programmatic/semantic/role-semantic-store";
import { getSkillsForSlug } from "@/lib/programmatic/block-composer/role-skills";
import { normalizeRoleSlug } from "@/lib/programmatic/utils/normalize-role-slug";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

export type RoleInsightsData = {
  slug: string;
  title: string;
  overview: string;
  salary: {
    low: number | null;
    high: number | null;
    median: number | null;
  };
  quickFacts: {
    remoteStatus: string;
    seniority: string;
    activeRoles?: number | null;
    dominantTech?: string[];
  };
  keySkills: string[];
  responsibilities: string[];
  relatedRoles: Array<{
    slug: string;
    title: string;
    matchScore?: number | null;
    tags?: string[];
  }>;
  metrics: {
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    trendLabel?: string | null;
  };
};

/**
 * Get shared insights data for a role slug
 * Reuses logic from /remote-jobs/[slug]/insights/page.tsx
 * This is a data-only layer - no LLM calls, pure data aggregation
 */
export async function getRoleInsightsData(slug: string): Promise<RoleInsightsData | null> {
  console.log("[ROLE_INSIGHTS_DATA]", slug);

  const normalizedSlug = normalizeRoleSlug(slug);
  const roleConfig = getRoleConfig(normalizedSlug);

  if (!roleConfig) {
    console.warn("[ROLE_INSIGHTS_DATA][NOT_FOUND]", slug);
    return null;
  }

  const seo = resolveSeoForRole(roleConfig);

  // Get metrics (includes salary, active roles, trends)
  const metrics = await getRoleMetrics(normalizedSlug);

  // Get static salary as fallback
  const staticSalary = getRoleSalary(normalizedSlug);

  // Determine salary values (prefer metrics, fallback to static)
  const salary = {
    low: metrics.salaryLow ?? staticSalary?.min ?? null,
    high: metrics.salaryHigh ?? staticSalary?.max ?? null,
    median: metrics.salaryMedian ?? null,
  };

  // Get quick facts data
  const quickFactsData = getQuickFactsForRole(normalizedSlug);
  
  // Extract remote status and seniority from quick facts or metrics
  let remoteStatus = "Fully Remote";
  let seniority = metrics.seniority ?? "Mid";

  // Try to extract from quick facts
  const remoteFact = quickFactsData.find((f) => f.id === "remote" || f.label.toLowerCase().includes("remote"));
  if (remoteFact) {
    remoteStatus = remoteFact.value;
  }

  const seniorityFact = quickFactsData.find((f) => f.id === "seniority" || f.label.toLowerCase().includes("seniority"));
  if (seniorityFact) {
    const raw = String(seniorityFact.value).toLowerCase();

    if (raw.includes("entry") || raw.includes("junior")) {
      seniority = "Entry";
    } else if (raw.includes("mid") || raw.includes("intermediate")) {
      seniority = "Mid";
    } else if (raw.includes("senior") || raw.includes("lead")) {
      seniority = "Senior";
    } else {
      // kalau gak jelas, jangan ubah nilai seniority (tetap default)
      // biarin value awalnya aja
    }
  }

  // Get key skills
  const keySkills = getSkillsForSlug(normalizedSlug);

  // Get responsibilities - empty array for now (not used in insights page layout)
  // Can be enhanced later if needed from slot engine or semantic data
  const responsibilities: string[] = [];

  // Get related roles from knowledge graph
  const graphRelated = getRelatedRoles(normalizedSlug as ProgrammaticRoleSlug, 6);
  const relatedRoles = graphRelated.map((item) => {
    const cfg = getRoleConfig(item.slug);
    return {
      slug: item.slug,
      title: cfg?.title ?? item.slug,
      matchScore: Math.round(item.score * 100),
      tags: [], // Can be enhanced later with shared skills
    };
  });

  // Build overview from SEO description
  const overview = seo.description || `Discover remote ${roleConfig.title} opportunities from verified companies worldwide.`;

  return {
    slug: normalizedSlug,
    title: roleConfig.title,
    overview,
    salary,
    quickFacts: {
      remoteStatus,
      seniority,
      activeRoles: metrics.activeRoles,
      dominantTech: metrics.dominantTech,
    },
    keySkills,
    responsibilities,
    relatedRoles,
    metrics: {
      activeRoles: metrics.activeRoles,
      jobsLast30d: metrics.jobsLast30d,
      trendLabel: metrics.trendLabel,
    },
  };
}
