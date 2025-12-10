import { supabaseAdmin } from "@/lib/supabase/admin";
import { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

export type RelatedRoleResult = {
  slug: string;
  score: number;
};

/**
 * Builds automatic related roles using skill overlap (Jaccard similarity).
 *
 * Formula: score = |intersection(skillsA, skillsB)| / |union(skillsA, skillsB)|
 *
 * @param slug - The role to find related roles for
 * @param limit - Maximum number of related roles to return (default: 5)
 */
export async function buildAutoRelatedRoles(
  slug: ProgrammaticRoleSlug,
  limit = 5
): Promise<RelatedRoleResult[]> {
  console.log("[RELATED_AUTO][BUILD]", slug);

  // Fetch all skill stats from database
  const { data: allStats, error } = await supabaseAdmin
    .from("role_skill_stats")
    .select("slug, skill");

  if (error) {
    console.error("[RELATED_AUTO][ERROR]", slug, error);
    return [];
  }

  if (!allStats || allStats.length === 0) {
    console.log("[RELATED_AUTO][NO_DATA]", slug);
    return [];
  }

  // Group skills by role slug
  const byRole: Record<string, string[]> = {};
  allStats.forEach((row: any) => {
    if (!byRole[row.slug]) {
      byRole[row.slug] = [];
    }
    byRole[row.slug].push(row.skill);
  });

  // Get skills for target role
  const targetSkills = new Set(byRole[slug] || []);
  if (targetSkills.size === 0) {
    console.log("[RELATED_AUTO][NO_SKILLS]", slug);
    return [];
  }

  // Calculate Jaccard similarity for all other roles
  const scores: Array<{ slug: string; score: number }> = [];

  for (const [otherSlug, skills] of Object.entries(byRole)) {
    if (otherSlug === slug) continue; // Skip self

    const setA = targetSkills;
    const setB = new Set(skills);

    // Calculate intersection
    const intersection = Array.from(setA).filter((x) => setB.has(x)).length;

    // Calculate union
    const union = new Set([...Array.from(setA), ...Array.from(setB)]).size;

    // Jaccard similarity
    const score = union > 0 ? intersection / union : 0;

    if (score > 0) {
      scores.push({ slug: otherSlug, score });
    }
  }

  // Sort by score descending and take top N
  const sorted = scores
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  console.log(
    "[RELATED_AUTO][RESULT]",
    slug,
    `${sorted.length} related roles (top score: ${sorted[0]?.score.toFixed(3) || 0})`
  );

  return sorted.map((s) => ({
    slug: s.slug,
    score: Math.round(s.score * 100), // Convert to percentage (0-100)
  }));
}
