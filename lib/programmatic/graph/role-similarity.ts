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
  let union = new Set<string>();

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
 * Hybrid similarity v1.
 *
 * Komposisi:
 * - 0.6 * embedding
 * - 0.3 * keywords
 * - 0.1 * category boost
 *
 * Output: nilai 0–1.
 */
export function hybridRoleSimilarity(
  slugA: string,
  slugB: string,
): number {
  if (slugA === slugB) return 0;

  const embedScore = embeddingSimilarity(slugA, slugB);
  const keywordScore = keywordSimilarity(slugA, slugB);
  const catBoost = categoryBoost(slugA, slugB);

  const score = 0.6 * embedScore + 0.3 * keywordScore + catBoost;

  // Clamp ke 0–1 buat amannya
  if (score < 0) return 0;
  if (score > 1) return 1;
  return score;
}
