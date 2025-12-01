/**
 * Knowledge Graph v1 (Phase 3C - Sandbox)
 * 
 * Combines Discovery Engine overlap scores with Embedding similarity
 * to create a comprehensive knowledge graph of role relationships.
 */

import { findRelatedRolesByOverlap } from "../discovery/discovery";
import { findRelatedRolesByEmbedding } from "../embeddings/similarity";
import { listAllSemanticContexts } from "../semantic/resolver";
import type { RelatedRoleResult } from "../discovery/discovery";
import type { RelatedRoleByEmbeddingResult } from "../embeddings/similarity";

/**
 * Graph edge representing relationship between two roles
 */
export interface GraphEdge {
  slug: string;
  overlapScore: number;
  embeddingSimilarity: number;
  combinedScore: number;
}

/**
 * Graph node representing a role with its relationships
 */
export interface GraphNode {
  slug: string;
  related: GraphEdge[];
}

/**
 * Complete knowledge graph structure
 */
export interface KnowledgeGraph {
  nodes: GraphNode[];
  generatedAt: string;
}

/**
 * Options for building knowledge graph
 */
export interface BuildGraphOptions {
  /** Maximum number of related roles per node (default: 10) */
  limit?: number;
  /** Minimum combined score threshold (default: 0.15) */
  minScore?: number;
  /** Weight for embedding similarity (default: 0.7) */
  embeddingWeight?: number;
  /** Weight for overlap score (default: 0.3) */
  overlapWeight?: number;
}

/**
 * Calculate combined score from overlap and embedding similarity
 * Formula: combinedScore = (embeddingSim * embeddingWeight) + (overlapScore * overlapWeight)
 */
function calculateCombinedScore(
  overlapScore: number,
  embeddingSimilarity: number,
  embeddingWeight: number = 0.7,
  overlapWeight: number = 0.3
): number {
  return embeddingSimilarity * embeddingWeight + overlapScore * overlapWeight;
}

/**
 * Build knowledge graph for all roles
 * Combines Discovery Engine overlap scores with Embedding similarity
 */
export function buildKnowledgeGraph(
  options?: BuildGraphOptions
): KnowledgeGraph {
  const limit = options?.limit ?? 10;
  const minScore = options?.minScore ?? 0.15;
  const embeddingWeight = options?.embeddingWeight ?? 0.7;
  const overlapWeight = options?.overlapWeight ?? 0.3;

  // Get all slugs from both engines
  const overlapBySlug = new Map<string, RelatedRoleResult[]>();
  const embeddingBySlug = new Map<string, RelatedRoleByEmbeddingResult[]>();

  // Process each role
  const nodes: GraphNode[] = [];

  // Get all slugs from semantic contexts
  const allContexts = listAllSemanticContexts();
  
  for (const ctx of allContexts) {
    const slug = ctx.slug;
    
    // Get overlap results
    const overlapRelated = findRelatedRolesByOverlap(slug, { limit: limit * 2 });
    overlapBySlug.set(slug, overlapRelated);
    
    // Get embedding results
    const embeddingRelated = findRelatedRolesByEmbedding(slug, { limit: limit * 2 });
    embeddingBySlug.set(slug, embeddingRelated);
  }

  // Build graph nodes
  for (const ctx of allContexts) {
    const slug = ctx.slug;
    const overlapRelated = overlapBySlug.get(slug) || [];
    const embeddingRelated = embeddingBySlug.get(slug) || [];

    // Create a map for quick lookup
    const overlapMap = new Map<string, RelatedRoleResult>();
    for (const result of overlapRelated) {
      overlapMap.set(result.slug, result);
    }

    const embeddingMap = new Map<string, RelatedRoleByEmbeddingResult>();
    for (const result of embeddingRelated) {
      embeddingMap.set(result.slug, result);
    }

    // Combine results
    const combinedSlugs = new Set([
      ...overlapRelated.map((r) => r.slug),
      ...embeddingRelated.map((r) => r.slug),
    ]);

    const edges: GraphEdge[] = [];

    for (const targetSlug of combinedSlugs) {
      const overlapResult = overlapMap.get(targetSlug);
      const embeddingResult = embeddingMap.get(targetSlug);

      const overlapScore = overlapResult?.score ?? 0;
      const embeddingSimilarity = embeddingResult?.similarity ?? 0;

      const combinedScore = calculateCombinedScore(
        overlapScore,
        embeddingSimilarity,
        embeddingWeight,
        overlapWeight
      );

      // Filter by minimum score
      if (combinedScore < minScore) {
        continue;
      }

      edges.push({
        slug: targetSlug,
        overlapScore,
        embeddingSimilarity,
        combinedScore,
      });
    }

    // Sort by combined score descending and limit
    edges.sort((a, b) => b.combinedScore - a.combinedScore);
    const limitedEdges = edges.slice(0, limit);

    nodes.push({
      slug,
      related: limitedEdges,
    });
  }

  return {
    nodes,
    generatedAt: new Date().toISOString(),
  };
}

/**
 * Get graph node for a specific slug
 */
export function getGraphNode(slug: string, graph: KnowledgeGraph): GraphNode | null {
  return graph.nodes.find((node) => node.slug === slug) || null;
}

/**
 * Get top related roles for a specific slug from the graph
 */
export function getTopRelatedRoles(
  slug: string,
  graph: KnowledgeGraph,
  limit: number = 10
): GraphEdge[] {
  const node = getGraphNode(slug, graph);
  if (!node) {
    return [];
  }

  return node.related.slice(0, limit);
}

