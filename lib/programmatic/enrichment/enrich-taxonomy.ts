// lib/programmatic/enrichment/enrich-taxonomy.ts

import { ProgrammaticRoleSlug } from "@/lib/programmatic/types";
import { extractSkillsForRole } from "@/lib/programmatic/skill-stats/extract-skills";
import { classifyRoleFamily } from "@/lib/programmatic/taxonomy/classify-family";
import { buildAutoRelatedRoles } from "@/lib/programmatic/related/auto-related";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Enriches a role with taxonomy data (skill stats, family, related roles).
 * This function is idempotent and safe to run multiple times.
 *
 * Steps:
 * 1. Extract and save skill statistics
 * 2. Classify role family
 * 3. Build auto-related roles (requires skill stats from all roles)
 * 4. Save family and pathways to role_enriched
 */
export async function enrichRoleTaxonomy(slug: ProgrammaticRoleSlug) {
  console.log("[ENRICH_TAXONOMY] START", slug);

  try {
    // STEP 1: Extract and save skill statistics
    console.log("[ENRICH_TAXONOMY][1/4] Extracting skill stats...");
    const stats = await extractSkillsForRole(slug);

    if (stats.length > 0) {
      const { error: skillsError } = await supabaseAdmin
        .from("role_skill_stats")
        .upsert(
          stats.map((s) => ({
            slug,
            skill: s.skill,
            count: s.count,
            percentage: s.percentage,
          })),
          { onConflict: "slug,skill" }
        );

      if (skillsError) {
        console.error("[ENRICH_TAXONOMY][SKILLS_ERROR]", slug, skillsError);
      } else {
        console.log("[ENRICH_TAXONOMY][SKILLS_OK]", slug, `${stats.length} skills`);
      }
    } else {
      console.log("[ENRICH_TAXONOMY][SKILLS_EMPTY]", slug);
    }

    // STEP 2: Classify role family
    console.log("[ENRICH_TAXONOMY][2/4] Classifying role family...");
    const family = await classifyRoleFamily(slug);

    // STEP 3: Build auto-related roles
    console.log("[ENRICH_TAXONOMY][3/4] Building related roles...");
    const related = await buildAutoRelatedRoles(slug, 5);

    // STEP 4: Save family and pathways to role_enriched
    console.log("[ENRICH_TAXONOMY][4/4] Saving to role_enriched...");

    // Prepare pathways data
    const pathways = related.map((r) => ({
      slug: r.slug,
      label: r.slug
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" "),
      score: r.score,
    }));

    // Check if we need to update (only update if family or pathways changed)
    const { data: existing } = await supabaseAdmin
      .from("role_enriched")
      .select("family, pathways")
      .eq("slug", slug)
      .maybeSingle();

    const needsUpdate =
      !existing ||
      existing.family !== family ||
      JSON.stringify(existing.pathways) !== JSON.stringify(pathways);

    if (!needsUpdate) {
      console.log("[ENRICH_TAXONOMY][SKIP] No changes for", slug);
      return;
    }

    const { error: upsertError } = await supabaseAdmin
      .from("role_enriched")
      .upsert(
        {
          slug,
          family,
          pathways,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "slug" }
      );

    if (upsertError) {
      console.error("[ENRICH_TAXONOMY][UPSERT_ERROR]", slug, upsertError);
    } else {
      console.log(
        "[ENRICH_TAXONOMY][SUCCESS]",
        slug,
        `family=${family}, related=${pathways.length}`
      );
    }
  } catch (err) {
    console.error("[ENRICH_TAXONOMY][ERROR]", slug, err);
    throw err;
  }
}

/**
 * Batch enrichment for all roles.
 * Safe to run multiple times - will skip roles that don't need updates.
 */
export async function enrichAllRoleTaxonomy() {
  console.log("[ENRICH_TAXONOMY_BATCH] Starting batch enrichment...");

  // Import here to avoid circular dependency
  const { getAllProgrammaticSlugs } = await import(
    "@/lib/programmatic/utils/get-all-slugs"
  );

  const slugs = getAllProgrammaticSlugs();
  console.log("[ENRICH_TAXONOMY_BATCH] Processing", slugs.length, "roles");

  let processed = 0;
  let errored = 0;

  for (const slug of slugs) {
    try {
      await enrichRoleTaxonomy(slug);
      processed++;
    } catch (err) {
      console.error("[ENRICH_TAXONOMY_BATCH][ERROR]", slug, err);
      errored++;
    }
  }

  console.log("\n[ENRICH_TAXONOMY_BATCH] COMPLETE");
  console.log("  Processed:", processed);
  console.log("  Errored:", errored);
  console.log("  Total:", slugs.length);
}
