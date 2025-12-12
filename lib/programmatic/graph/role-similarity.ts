// lib/programmatic/graph/role-similarity.ts

/**
 * Knowledge Graph v2 — Similarity Engine v1
 *
 * Komponen:
 * - keyword similarity (Jaccard-like)
 * - category boost
 * - embedding similarity (stub, siap di-wire ke client Phase 3)
 * - hybrid score: menggabungkan semua komponen
 */

import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";
import { getRoleSemantic } from "@/lib/programmatic/semantic/role-semantic-store";
import { rolesConfig } from "@/lib/programmatic/data/roles.config";
import * as fs from "fs";
import * as path from "path";

/**
 * Normalisasi kata (huruf kecil, trim).
 */
function normalizeToken(token: string): string {
  return token.trim().toLowerCase();
}

/**
 * Ambil set keywords ter-normalisasi untuk role.
 * Sumber:
 * - semantic.keywords
 * - semantic.coreSkills
 * (Optional: bisa ditambah dari title / config kalau ingin)
 */
export function getRoleKeywordSet(slug: string): Set<string> {
  const semantic = getRoleSemantic(slug);
  const set = new Set<string>();

  if (!semantic) return set;

  for (const kw of semantic.keywords ?? []) {
    const norm = normalizeToken(kw);
    if (norm) set.add(norm);
  }

  for (const skill of semantic.coreSkills ?? []) {
    const norm = normalizeToken(skill);
    if (norm) set.add(norm);
  }

  return set;
}

/**
 * Keyword similarity sederhana (Jaccard).
 * Range 0–1.
 */
export function keywordSimilarity(
  slugA: string,
  slugB: string,
): number {
  if (slugA === slugB) return 1;

  const a = getRoleKeywordSet(slugA);
  const b = getRoleKeywordSet(slugB);

  if (a.size === 0 || b.size === 0) return 0;

  let intersection = 0;
  const union = new Set<string>();

  for (const token of a) {
    union.add(token);
    if (b.has(token)) {
      intersection += 1;
    }
  }

  for (const token of b) {
    union.add(token);
  }

  if (union.size === 0) return 0;

  return intersection / union.size;
}

/**
 * Category boost sederhana.
 * Jika category sama → boost kecil.
 */
export function categoryBoost(
  slugA: string,
  slugB: string,
): number {
  if (slugA === slugB) return 0;

  const roleA = getRoleConfig(slugA);
  const roleB = getRoleConfig(slugB);

  if (!roleA || !roleB) return 0;

  if (roleA.category === roleB.category) {
    return 0.1;
  }

  return 0;
}

/**
 * Type for enriched role data from JSON files
 */
type EnrichedRoleData = {
  skills_cluster?: {
    hard_skills?: string[];
    soft_skills?: string[];
  };
};

/**
 * Helper to get skills for a role
 * Tries enriched JSON first, falls back to rolesConfig skill_clusters
 */
function getSkillsForRole(roleSlug: string): string[] {
  try {
    // Try to read from enriched JSON first
    const jsonPath = path.join(
      process.cwd(),
      "lib",
      "programmatic",
      "data",
      "role-enriched",
      `${roleSlug}.json`
    );

    if (fs.existsSync(jsonPath)) {
      const data = JSON.parse(
        fs.readFileSync(jsonPath, "utf-8")
      ) as EnrichedRoleData;
      if (data.skills_cluster?.hard_skills) {
        return data.skills_cluster.hard_skills;
      }
    }
  } catch {
    // Silent fail - will try fallback
  }

  // Fallback to rolesConfig skill_clusters
  const roleConfig = rolesConfig[roleSlug];
  if (roleConfig?.skill_clusters) {
    return roleConfig.skill_clusters;
  }

  return [];
}

/**
 * Skill cluster overlap similarity.
 * Calculates Jaccard similarity based on shared skills from:
 * - Enriched JSON (skills_cluster.hard_skills)
 * - rolesConfig (skill_clusters) as fallback
 *
 * Range 0–1.
 */
export function skillClusterSimilarity(
  slugA: string,
  slugB: string,
): number {
  if (slugA === slugB) return 1;

  const skillsA = getSkillsForRole(slugA);
  const skillsB = getSkillsForRole(slugB);

  if (skillsA.length === 0 || skillsB.length === 0) return 0;

  // Normalize skills to lowercase for case-insensitive matching
  const setA = new Set(skillsA.map((s) => s.toLowerCase().trim()));
  const setB = new Set(skillsB.map((s) => s.toLowerCase().trim()));

  let intersection = 0;
  for (const skill of setA) {
    if (setB.has(skill)) {
      intersection++;
    }
  }

  const union = new Set([...setA, ...setB]);

  if (union.size === 0) return 0;

  return intersection / union.size;
}

/**
 * Embedding similarity stub.
 *
 * TODO:
 * - sambungkan ke embedding client jika sudah siap
 * - ambil vector per role dari store/vector DB
 * - hitung cosine similarity (0–1)
 *
 * Untuk sekarang, kembalikan 0.5 sebagai baseline netral.
 */
export function embeddingSimilarity(
  _slugA: string,
  _slugB: string,
): number {
  // Placeholder value tengah-tengah.
  // Begitu embedding siap, ganti dengan real cosine similarity.
  return 0.5;
}

/**
 * Hybrid similarity v2 (Phase 35: Pathways v2).
 *
 * Komposisi:
 * - 0.5 * skill cluster overlap (NEW - Phase 35)
 * - 0.3 * keywords
 * - 0.1 * embedding (placeholder)
 * - 0.1 * category boost
 *
 * Output: nilai 0–1.
 */
export function hybridRoleSimilarity(
  slugA: string,
  slugB: string,
): number {
  if (slugA === slugB) return 0;

  const skillScore = skillClusterSimilarity(slugA, slugB);
  const keywordScore = keywordSimilarity(slugA, slugB);
  const embedScore = embeddingSimilarity(slugA, slugB);
  const catBoost = categoryBoost(slugA, slugB);

  const score = 0.5 * skillScore + 0.3 * keywordScore + 0.1 * embedScore + catBoost;

  // Clamp ke 0–1 buat amannya
  if (score < 0) return 0;
  if (score > 1) return 1;
  return score;
}
