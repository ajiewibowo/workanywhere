/**
 * Similarity Engine v1 (Phase 3C - Sandbox)
 * 
 * Functions for calculating cosine similarity between embedding vectors
 * and finding related roles based on embedding similarity.
 */

import { getAllEmbeddingVectors, getEmbeddingVector } from "./generate";
import { listAllSemanticContexts } from "../semantic/resolver";
import type { SemanticContext } from "../semantic/types";

/**
 * Options for finding related roles by embedding similarity
 */
export interface FindRelatedByEmbeddingOptions {
  /** Maximum number of results to return (default: 10) */
  limit?: number;
  /** Minimum similarity score threshold (default: 0.2) */
  minScore?: number;
}

/**
 * Result type for related roles by embedding similarity
 */
export interface RelatedRoleByEmbeddingResult {
  slug: string;
  context: SemanticContext;
  similarity: number;
}

/**
 * Calculate cosine similarity between two embedding vectors
 * Returns a value between -1 and 1, where 1 means identical vectors
 */
export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < a.length; i++) {
    dotProduct += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }

  const denominator = Math.sqrt(normA) * Math.sqrt(normB);
  if (denominator === 0) {
    return 0;
  }

  return dotProduct / denominator;
}

/**
 * Normalize cosine similarity from [-1, 1] range to [0, 1] range
 * This makes it easier to compare with overlap scores
 */
export function normalizeSimilarity(similarity: number): number {
  // Cosine similarity ranges from -1 to 1
  // Normalize to 0 to 1: (similarity + 1) / 2
  return (similarity + 1) / 2;
}

/**
 * Find related roles for a given slug based on embedding similarity
 * 
 * Returns roles sorted by similarity score (highest first), excluding the source slug.
 * Results are filtered by minimum score threshold and limited to top N results.
 * 
 * @param slug The slug to find related roles for
 * @param options Optional configuration (limit, minScore)
 * @returns Array of RelatedRoleByEmbeddingResult objects sorted by similarity (descending)
 */
export function findRelatedRolesByEmbedding(
  slug: string,
  options?: FindRelatedByEmbeddingOptions
): RelatedRoleByEmbeddingResult[] {
  const sourceVector = getEmbeddingVector(slug);
  if (!sourceVector || sourceVector.vector.length === 0) {
    return [];
  }

  const limit = options?.limit ?? 10;
  const minScore = options?.minScore ?? 0.2;

  const allVectors = getAllEmbeddingVectors();
  const allContexts = listAllSemanticContexts();
  const results: RelatedRoleByEmbeddingResult[] = [];

  for (const [targetSlug, targetVector] of Object.entries(allVectors)) {
    // Skip the source slug itself
    if (targetSlug === slug) {
      continue;
    }

    // Skip if vector is empty
    if (targetVector.vector.length === 0) {
      continue;
    }

    // Calculate cosine similarity
    const rawSimilarity = cosineSimilarity(
      sourceVector.vector,
      targetVector.vector
    );
    
    // Normalize to [0, 1] range
    const normalizedSimilarity = normalizeSimilarity(rawSimilarity);

    // Filter by minimum score threshold
    if (normalizedSimilarity < minScore) {
      continue;
    }

    // Find corresponding SemanticContext
    const context = allContexts.find((ctx) => ctx.slug === targetSlug);
    if (!context) {
      continue;
    }

    results.push({
      slug: targetSlug,
      context,
      similarity: normalizedSimilarity,
    });
  }

  // Sort by similarity descending, then limit results
  return results
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, limit);
}

