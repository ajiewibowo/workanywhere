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
import { supabaseAdmin } from "@/lib/supabase/admin";
import { buildQuickFacts, type QuickFactItem } from "./build-quick-facts";
import { getCanonicalRoleMetadata, isCanonicalRoleSlug } from "@/lib/programmatic/role/canonicalRoleRegistry";
import { buildUIBlocksForRole, type UIBlocks } from "@/lib/programmatic/ui-mapper/buildUIBlocksForRole";
import { ensureRoleEnriched } from "@/lib/programmatic/role/ensureRoleEnriched";
import { normalizeRoleInsights } from "@/lib/programmatic/data/normalize-role-insights";

export type RoleInsightsData = {
  slug: string;
  title: string;
  overview: string;
  hero?: string | null; // NEW: Enriched hero copy
  summary?: string | null; // NEW: Enriched summary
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
  quickFactsList?: QuickFactItem[]; // NEW: Built Quick Facts list for UI
  keySkills: string[];
  responsibilities: string[];
  relatedRoles: Array<{
    slug: string;
    title: string;
    matchScore?: number | null;
    tags?: string[];
  }>;
  pathways?: Array<{
    title: string;
    description?: string;
    slug?: string;
  }>; // Raw pathways data from database for Career Paths section
  metrics: {
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    trendLabel?: string | null;
  };
  // Phase 31: UI Mapper blocks for canonical roles
  canonical?: ReturnType<typeof getCanonicalRoleMetadata>;
  uiBlocks?: UIBlocks | null;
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

  console.log("[DEBUG_ROLE_INSIGHTS_SLUGS]", { rawSlug: slug, normalizedSlug });

  // 1) Load enriched hero + summary + pathways (related roles) from Supabase
  const { data: enriched, error } = await supabaseAdmin
    .from("role_enriched")
    .select("slug, hero, summary, pathways")
    .eq("slug", normalizedSlug)
    .maybeSingle();

  console.log("[DEBUG_ROLE_INSIGHTS_ENRICHED]", { enriched, error });
  console.log("[ROLE_INSIGHTS_DATA][ENRICHED_ROW]", enriched);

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
  const remoteFact = quickFactsData.find(
    (f) => f.id === "remote" || f.label.toLowerCase().includes("remote"),
  );
  if (remoteFact) {
    remoteStatus = remoteFact.value;
  }

  const seniorityFact = quickFactsData.find(
    (f) => f.id === "seniority" || f.label.toLowerCase().includes("seniority"),
  );
  if (seniorityFact) {
    const raw = String(seniorityFact.value).toLowerCase();

    if (raw.includes("entry") || raw.includes("junior")) {
      seniority = "Entry";
    } else if (raw.includes("mid") || raw.includes("intermediate")) {
      seniority = "Mid";
    } else if (raw.includes("senior") || raw.includes("lead")) {
      seniority = "Senior";
    } else {
      // kalau gak jelas, biarkan nilai awalnya
    }
  }

  // Get key skills
  const keySkills = getSkillsForSlug(normalizedSlug);

  // Get responsibilities - empty array for now (not used in insights page layout)
  const responsibilities: string[] = [];

  // -------- RELATED ROLES (NEW PRIORITY: Supabase pathways, fallback ke graph) --------
  // IMPORTANT:
  // relatedRoles is a structural relationship graph.
  // DO NOT accept AI-generated narrative text or career descriptions.
  // Source must be deterministic (mapping / similarity score).
  // Only accept data with valid slug + title structure.
  let relatedRoles: RoleInsightsData["relatedRoles"] = [];

  const pathways = (enriched as any)?.pathways as
    | { slug: string; title?: string; label?: string; description?: string; score?: number | null }[]
    | null
    | undefined;

  if (Array.isArray(pathways) && pathways.length > 0) {
    console.log(
      "[ROLE_INSIGHTS_DATA][RELATED_ROLES_FROM_PATHWAYS_RAW]",
      normalizedSlug,
      "count=",
      pathways.length,
    );

    // HARD GUARD: Filter out invalid entries (AI-generated or malformed)
    // Must have slug AND (title OR label)
    const validPathways = pathways
      .filter((item) => {
        const hasSlug = typeof item.slug === "string" && item.slug.trim().length > 0;
        const hasTitle = (item.title && item.title.trim().length > 0) ||
                        (item.label && item.label.trim().length > 0);
        const hasValidScore = item.score === null || item.score === undefined || typeof item.score === "number";

        // Reject entries with description but no slug (likely AI-generated career paths)
        if (item.description && !hasSlug) {
          console.warn("[ROLE_INSIGHTS_DATA][REJECTED_AI_PATHWAY]", item);
          return false;
        }

        return hasSlug && hasTitle && hasValidScore;
      })
      .slice(0, 6);

    if (validPathways.length === 0) {
      console.warn(
        "[ROLE_INSIGHTS_DATA][ALL_PATHWAYS_INVALID]",
        normalizedSlug,
        "falling back to graph",
      );
    } else {
      relatedRoles = validPathways.map((item) => ({
        slug: item.slug,
        title: item.title ?? item.label ?? item.slug,
        matchScore: typeof item.score === "number" ? item.score : null,
        tags: [],
      }));

      console.log(
        "[ROLE_INSIGHTS_DATA][RELATED_ROLES_FROM_PATHWAYS]",
        normalizedSlug,
        "valid=",
        relatedRoles.length,
      );
    }
  }

  // Fallback to graph if no valid pathways
  if (relatedRoles.length === 0) {
    const graphRelated = getRelatedRoles(normalizedSlug as ProgrammaticRoleSlug, 6);
    relatedRoles = graphRelated.map((item) => {
      const cfg = getRoleConfig(item.slug);
      return {
        slug: item.slug,
        title: cfg?.title ?? item.slug,
        matchScore: Math.round(item.score * 100),
        tags: [],
      };
    });

    console.log(
      "[ROLE_INSIGHTS_DATA][RELATED_ROLES_FROM_GRAPH]",
      normalizedSlug,
      "count=",
      relatedRoles.length,
    );
  }

  // -------------------------------------------------------------------
  // HARD FILTER: Only allow canonical roles with valid matchScore
  // This ensures no 404s and no cards without match percentages
  // -------------------------------------------------------------------
  const normalizedRelatedRoles = relatedRoles
    .filter((r) => {
      if (!r?.slug) return false;
      if (typeof r.matchScore !== "number") return false;
      if (!isCanonicalRoleSlug(r.slug)) {
        console.warn("[RELATED_ROLE_DROPPED_NON_CANONICAL]", r.slug);
        return false;
      }
      return true;
    })
    .map((r) => {
      const canonicalMeta = getCanonicalRoleMetadata(r.slug);
      return {
        slug: r.slug,
        title: canonicalMeta?.label ?? r.title,
        matchScore: Math.round(r.matchScore!),
        tags: r.tags ?? [],
      };
    })
    .slice(0, 6);

  console.log(
    "[RELATED_ROLES_CANONICAL_FILTER]",
    normalizedSlug,
    `filtered ${relatedRoles.length} -> ${normalizedRelatedRoles.length}`,
  );
  // -------------------------------------------------------------------

  // Build overview from SEO description
  const overview =
    seo.description ||
    `Discover remote ${roleConfig.title} opportunities from verified companies worldwide.`;

  const result = {
    slug: normalizedSlug,
    title: roleConfig.title,
    overview,
    hero: enriched?.hero ?? null, // enriched hero or null
    summary: enriched?.summary ?? null, // enriched summary or null
    salary,
    quickFacts: {
      remoteStatus,
      seniority,
      activeRoles: metrics.activeRoles,
      dominantTech: metrics.dominantTech,
    },
    keySkills,
    responsibilities,
    relatedRoles: normalizedRelatedRoles, // Canonical roles only with required matchScore
    pathways: pathways as Array<{ title: string; description?: string; slug?: string }> | undefined, // Raw pathways for Career Paths UI
    metrics: {
      activeRoles: metrics.activeRoles,
      jobsLast30d: metrics.jobsLast30d,
      trendLabel: metrics.trendLabel,
    },
  };

  // --- STEP 3B: NORMALIZE DATA WITH CATEGORY-BASED FALLBACKS ---
  // Ensure all required fields are present using category fallbacks
  // Pass normalizedSlug to compute accurate matchScore for fallback related roles
  const { normalized: normalizedResult, logs } = normalizeRoleInsights(
    result,
    roleConfig.category,
    normalizedSlug,
  );

  if (logs.length > 0) {
    console.log(
      `[ROLE_INSIGHTS_DATA][NORMALIZATION_COMPLETE]`,
      normalizedSlug,
      `applied ${logs.length} fallback(s):`,
      logs.map(l => l.field).join(", "),
    );
  }

  // --- STEP 3C: FINAL VALIDATION OF RELATED ROLES ---
  // Re-validate relatedRoles after normalization to ensure all have matchScore
  // This catches any edge cases where normalization added roles
  const finalRelatedRoles = normalizedResult.relatedRoles
    .filter((r) => {
      if (!r?.slug) return false;
      if (typeof r.matchScore !== "number") {
        console.warn("[FINAL_VALIDATION_DROPPED_NO_SCORE]", r.slug);
        return false;
      }
      if (!isCanonicalRoleSlug(r.slug)) {
        console.warn("[FINAL_VALIDATION_DROPPED_NON_CANONICAL]", r.slug);
        return false;
      }
      return true;
    })
    .map((r) => ({
      slug: r.slug,
      title: r.title,
      matchScore: Math.round(r.matchScore!),
      tags: r.tags ?? [],
    }))
    .slice(0, 6);

  normalizedResult.relatedRoles = finalRelatedRoles;

  console.log(
    `[FINAL_RELATED_ROLES_COUNT]`,
    normalizedSlug,
    `count=${finalRelatedRoles.length}`,
  );

  // Build Quick Facts list from normalized data
  const quickFactsList = buildQuickFacts(normalizedResult);

  // --- PHASE 31 UI MAPPER ---
  let uiBlocks = null;
  const canonicalMeta = getCanonicalRoleMetadata(normalizedSlug);

  if (canonicalMeta) {
    try {
      const enrichedRow = await ensureRoleEnriched(normalizedSlug);
      uiBlocks = buildUIBlocksForRole({
        canonical: canonicalMeta,
        enriched: enrichedRow ?? null,
        slug: normalizedSlug,
      });
      console.log("[PHASE31_UI_MAPPER_ACTIVATED]", { slug: normalizedSlug, blocks: uiBlocks.length });
    } catch (err) {
      console.error("[PHASE31_UI_MAPPER_ERROR]", err);
    }
  }

  return {
    ...normalizedResult,
    quickFactsList,
    canonical: canonicalMeta ?? undefined,
    uiBlocks,
  };
}
