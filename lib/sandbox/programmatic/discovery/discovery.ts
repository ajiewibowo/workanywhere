/**
 * Discovery Engine v1 (Phase 3B - Sandbox)
 * 
 * Functions for discovering semantic relationships between roles.
 * Calculates similarity scores and finds related roles based on skill/keyword overlap.
 */

import { getSemanticContext, listAllSemanticContexts } from "../semantic/resolver";
import type { SemanticContext } from "../semantic/types";

/**
 * Options for finding related roles by overlap
 */
export interface FindRelatedOptions {
  /** Maximum number of results to return (default: 10) */
  limit?: number;
  /** Minimum similarity score threshold (default: 0.2) */
  minScore?: number;
}

/**
 * Result type for related roles discovery
 */
export interface RelatedRoleResult {
  slug: string;
  context: SemanticContext;
  score: number;
  overlappingSkills: string[];
}

/**
 * Calculate semantic overlap score between two SemanticContext objects.
 * 
 * Uses Jaccard similarity for skills (weight: 0.8) and keywords (weight: 0.2).
 * Returns a score between 0 and 1, where 1 means identical contexts.
 * 
 * @param a First semantic context
 * @param b Second semantic context
 * @returns Similarity score between 0 and 1
 */
export function scoreSemanticOverlap(
  a: SemanticContext,
  b: SemanticContext
): number {
  // Normalize skills to lowercase sets for comparison
  const skillsA = new Set(a.skills.map((s) => s.toLowerCase()));
  const skillsB = new Set(b.skills.map((s) => s.toLowerCase()));

  // Calculate Jaccard similarity for skills
  const skillsIntersection = new Set(
    [...skillsA].filter((s) => skillsB.has(s))
  );
  const skillsUnion = new Set([...skillsA, ...skillsB]);
  const skillScore =
    skillsUnion.size > 0 ? skillsIntersection.size / skillsUnion.size : 0;

  // Normalize keywords to lowercase sets for comparison
  const keywordsA = new Set(a.keywords.map((k) => k.toLowerCase()));
  const keywordsB = new Set(b.keywords.map((k) => k.toLowerCase()));

  // Calculate Jaccard similarity for keywords
  const keywordsIntersection = new Set(
    [...keywordsA].filter((k) => keywordsB.has(k))
  );
  const keywordsUnion = new Set([...keywordsA, ...keywordsB]);
  const keywordScore =
    keywordsUnion.size > 0
      ? keywordsIntersection.size / keywordsUnion.size
      : 0;

  // Weighted combination: skills (80%) + keywords (20%)
  return skillScore * 0.8 + keywordScore * 0.2;
}

/**
 * Find all roles that have a specific skill.
 * 
 * @param skill The skill to search for (case-insensitive)
 * @returns Array of SemanticContext objects that include the skill
 */
export function findBySkill(skill: string): SemanticContext[] {
  const normalizedSkill = skill.toLowerCase();
  const allContexts = listAllSemanticContexts();

  return allContexts.filter((ctx) =>
    ctx.skills.some((s) => s.toLowerCase() === normalizedSkill)
  );
}

/**
 * Find roles that have at least a minimum overlap of skills from the provided list.
 * 
 * @param skills Array of skills to search for
 * @param minOverlap Minimum number of skills that must match (default: 1)
 * @returns Array of SemanticContext objects that match the criteria
 */
export function findBySkills(
  skills: string[],
  minOverlap: number = 1
): SemanticContext[] {
  if (skills.length === 0) {
    return [];
  }

  const normalizedSkills = new Set(skills.map((s) => s.toLowerCase()));
  const allContexts = listAllSemanticContexts();

  return allContexts.filter((ctx) => {
    const ctxSkills = new Set(ctx.skills.map((s) => s.toLowerCase()));
    const overlap = [...normalizedSkills].filter((s) => ctxSkills.has(s))
      .length;
    return overlap >= minOverlap;
  });
}

/**
 * Find related roles for a given slug based on semantic overlap.
 * 
 * Returns roles sorted by similarity score (highest first), excluding the source slug.
 * Results are filtered by minimum score threshold and limited to top N results.
 * 
 * @param slug The slug to find related roles for
 * @param options Optional configuration (limit, minScore)
 * @returns Array of RelatedRoleResult objects sorted by score (descending)
 */
export function findRelatedRolesByOverlap(
  slug: string,
  options?: FindRelatedOptions
): RelatedRoleResult[] {
  const sourceContext = getSemanticContext(slug);
  if (!sourceContext) {
    return [];
  }

  const limit = options?.limit ?? 10;
  const minScore = options?.minScore ?? 0.2;

  const allContexts = listAllSemanticContexts();
  const results: RelatedRoleResult[] = [];

  for (const ctx of allContexts) {
    // Skip the source slug itself
    if (ctx.slug === slug) {
      continue;
    }

    // Calculate overlap score
    const score = scoreSemanticOverlap(sourceContext, ctx);

    // Filter by minimum score threshold
    if (score < minScore) {
      continue;
    }

    // Calculate overlapping skills (case-insensitive)
    const sourceSkills = new Set(
      sourceContext.skills.map((s) => s.toLowerCase())
    );
    const ctxSkills = new Set(ctx.skills.map((s) => s.toLowerCase()));
    const overlappingSkills = [...sourceSkills]
      .filter((s) => ctxSkills.has(s))
      .map((s) => {
        // Return original casing from source context if available
        const original = sourceContext.skills.find(
          (sk) => sk.toLowerCase() === s
        );
        return original ?? s;
      });

    results.push({
      slug: ctx.slug,
      context: ctx,
      score,
      overlappingSkills,
    });
  }

  // Sort by score descending, then limit results
  return results
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}

