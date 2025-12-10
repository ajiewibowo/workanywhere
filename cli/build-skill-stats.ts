#!/usr/bin/env tsx
/**
 * Build skill stats for all roles
 * Usage: pnpm tsx cli/build-skill-stats.ts
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function run() {
  // Dynamic imports to ensure dotenv loads first
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { extractSkillsForRole } = await import("@/lib/programmatic/skill-stats/extract-skills");
  const { getAllProgrammaticSlugs } = await import("@/lib/programmatic/utils/get-all-slugs");

  console.log("[CLI][SKILL_STATS] Starting skill stats builder...");

  const slugs = getAllProgrammaticSlugs();
  console.log("[CLI][SKILL_STATS] Processing", slugs.length, "roles");

  let processed = 0;
  let errored = 0;

  for (const slug of slugs) {
    try {
      const stats = await extractSkillsForRole(slug);

      if (stats.length === 0) {
        console.log("[CLI][SKILL_STATS][SKIP]", slug, "- no skills found");
        continue;
      }

      // Upsert to role_skill_stats table
      const { error } = await supabaseAdmin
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

      if (error) {
        console.error("[CLI][SKILL_STATS][UPSERT_ERROR]", slug, error);
        errored++;
      } else {
        console.log("[CLI][SKILL_STATS][UPSERT_OK]", slug, `${stats.length} skills`);
        processed++;
      }
    } catch (err) {
      console.error("[CLI][SKILL_STATS][ERROR]", slug, err);
      errored++;
    }
  }

  console.log("\n[CLI][SKILL_STATS] COMPLETE");
  console.log("  Processed:", processed);
  console.log("  Errored:", errored);
  console.log("  Total:", slugs.length);
}

run().catch((err) => {
  console.error("[CLI][SKILL_STATS] Fatal error:", err);
  process.exit(1);
});
