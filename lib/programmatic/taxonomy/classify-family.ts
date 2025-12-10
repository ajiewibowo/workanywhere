import { supabaseAdmin } from "@/lib/supabase/admin";
import { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

/**
 * Role family classification rules.
 * Each family has signal keywords that indicate membership.
 */
const FAMILY_RULES = [
  {
    family: "engineering",
    signals: [
      "python",
      "node",
      "nodejs",
      "react",
      "aws",
      "kubernetes",
      "api",
      "docker",
      "git",
      "typescript",
      "javascript",
    ],
  },
  {
    family: "data",
    signals: ["sql", "analytics", "python", "spark", "etl", "tableau", "powerbi"],
  },
  {
    family: "design",
    signals: ["figma", "ux", "ui", "wireframe", "research", "sketch", "adobe"],
  },
  {
    family: "product",
    signals: ["roadmap", "stakeholder", "agile", "discovery", "jira", "scrum"],
  },
  {
    family: "marketing",
    signals: [
      "seo",
      "ads",
      "google",
      "content",
      "growth",
      "analytics",
      "facebook",
      "instagram",
    ],
  },
  {
    family: "security",
    signals: ["security", "iam", "pentest", "threat", "compliance", "firewall"],
  },
];

/**
 * Classifies a role into a family based on its skill stats.
 * Falls back to title-based inference if no skill data exists.
 */
export async function classifyRoleFamily(
  slug: ProgrammaticRoleSlug
): Promise<string> {
  console.log("[ROLE_FAMILY][CLASSIFY]", slug);

  // Try to classify based on skill stats
  const { data: stats } = await supabaseAdmin
    .from("role_skill_stats")
    .select("skill, percentage")
    .eq("slug", slug);

  if (!stats || stats.length === 0) {
    console.log("[ROLE_FAMILY][FALLBACK_TITLE]", slug);
    return inferFromTitle(slug);
  }

  const skills = stats.map((s) => s.skill.toLowerCase());

  let bestFamily = "general";
  let bestScore = 0;

  for (const rule of FAMILY_RULES) {
    let score = 0;
    for (const signal of rule.signals) {
      if (skills.includes(signal.toLowerCase())) {
        score++;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestFamily = rule.family;
    }
  }

  // If no signals matched, fall back to title
  if (bestScore === 0) {
    console.log("[ROLE_FAMILY][FALLBACK_TITLE]", slug);
    return inferFromTitle(slug);
  }

  console.log("[ROLE_FAMILY][RESULT]", slug, bestFamily, `(score: ${bestScore})`);
  return bestFamily;
}

/**
 * Infers family from role slug/title when skill data is unavailable.
 */
function inferFromTitle(slug: string): string {
  const s = slug.toLowerCase();

  if (
    s.includes("engineer") ||
    s.includes("developer") ||
    s.includes("devops") ||
    s.includes("sre")
  ) {
    return "engineering";
  }

  if (s.includes("designer") || s.includes("ux") || s.includes("ui")) {
    return "design";
  }

  if (s.includes("product")) {
    return "product";
  }

  if (s.includes("security")) {
    return "security";
  }

  if (s.includes("marketing") || s.includes("social-media")) {
    return "marketing";
  }

  if (s.includes("data") || s.includes("analytics")) {
    return "data";
  }

  if (s.includes("sales")) {
    return "sales";
  }

  if (s.includes("support") || s.includes("success")) {
    return "support";
  }

  return "general";
}
