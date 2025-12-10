import { ProgrammaticRoleSlug } from "@/lib/programmatic/types";
import { keywordClusters } from "@/lib/programmatic/keyword-clusters";
import { supabaseAdmin } from "@/lib/supabase/admin";

export type SkillStat = {
  skill: string;
  count: number;
  percentage: number;
};

/**
 * Extracts and counts skills from jobs matching a role slug.
 * Returns top 20 skills sorted by frequency.
 */
export async function extractSkillsForRole(
  slug: ProgrammaticRoleSlug
): Promise<SkillStat[]> {
  console.log("[SKILL_STATS][EXTRACT]", slug);

  const keywords = keywordClusters[slug];
  if (!keywords || keywords.length === 0) {
    console.log("[SKILL_STATS][NO_KEYWORDS]", slug);
    return [];
  }

  // Build OR query for keyword matching
  const keywordConditions = keywords
    .map((keyword) => `title.ilike.%${keyword}%`)
    .join(",");

  // Fetch jobs with skills
  const { data: jobs, error } = await supabaseAdmin
    .from("jobs")
    .select("id, title, skills")
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .or(keywordConditions)
    .order("posted_at", { ascending: false, nullsFirst: false })
    .limit(100); // Get more jobs for better skill stats

  if (error) {
    console.error("[SKILL_STATS][ERROR]", slug, error);
    return [];
  }

  if (!jobs || jobs.length === 0) {
    console.log("[SKILL_STATS][EMPTY_JOBS]", slug);
    return [];
  }

  const total = jobs.length;
  const freq: Record<string, number> = {};

  for (const job of jobs) {
    const skills = job.skills || [];
    for (const s of skills) {
      if (typeof s === "string" && s.trim()) {
        const key = s.toLowerCase().trim();
        freq[key] = (freq[key] || 0) + 1;
      }
    }
  }

  const stats = Object.entries(freq)
    .map(([skill, count]) => ({
      skill,
      count,
      percentage: Math.round((count / total) * 1000) / 1000, // Round to 3 decimals
    }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);

  console.log("[SKILL_STATS][RESULT]", slug, `${stats.length} skills from ${total} jobs`);
  return stats;
}
