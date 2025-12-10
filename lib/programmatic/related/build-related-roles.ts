// lib/programmatic/related/build-related-roles.ts

import type { RelatedRole, RoleMeta } from "./types";

/**
 * Hitung simple "similarity score" dari 2 RoleMeta.
 * - +2 kalau family sama (harusnya sudah difilter dulu)
 * - +1 kalau seniority sama (atau salah satunya "mixed")
 * - +1 per skill overlap (max 3)
 */
function scorePair(target: RoleMeta, candidate: RoleMeta): number {
  let score = 0;

  if (target.family === candidate.family) {
    score += 2;
  }

  if (
    target.seniority === candidate.seniority ||
    target.seniority === "mixed" ||
    candidate.seniority === "mixed"
  ) {
    score += 1;
  }

  const targetSkills = new Set((target.skills ?? []).map((s) => s.toLowerCase()));
  const candidateSkills = (candidate.skills ?? []).map((s) => s.toLowerCase());

  let overlaps = 0;
  for (const skill of candidateSkills) {
    if (targetSkills.has(skill)) {
      overlaps += 1;
      if (overlaps >= 3) break;
    }
  }
  score += overlaps;

  return score;
}

/**
 * Bangun related roles dari meta target + list semua role.
 * Output: array sorted desc by score, tanpa target sendiri.
 */
export function buildRelatedRolesFromMeta(
  target: RoleMeta,
  allRoles: RoleMeta[],
  maxItems = 6,
): RelatedRole[] {
  const candidates = allRoles.filter(
    (meta) => meta.slug !== target.slug && meta.family === target.family,
  );

  const scored = candidates
    .map((meta) => ({
      meta,
      score: scorePair(target, meta),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);

  const picked = scored.slice(0, maxItems);

  return picked.map(({ meta, score }) => ({
    slug: meta.slug,
    label: meta.label,
    score,
  }));
}
