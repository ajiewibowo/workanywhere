/**
 * Role Linking Engine v1 (Phase 3D - Production Integration)
 * 
 * Provides related roles functionality using Knowledge Graph v1 from sandbox.
 * Read-only access to graph data for production role pages.
 */

import { buildKnowledgeGraph, getTopRelatedRoles, type GraphEdge } from "@/lib/sandbox/programmatic/graph/graph";
import { findRelatedRolesByOverlap } from "@/lib/sandbox/programmatic/discovery/discovery";
import { getSemanticContext } from "@/lib/sandbox/programmatic/semantic/resolver";
import { resolveProgrammaticRole } from "../entity-resolver";

/**
 * Related role result for production use
 */
export interface RelatedRole {
  slug: string;
  title: string;
  combinedScore: number;
}

/**
 * Resolve title for a role slug
 * Tries sandbox semantic context first, then production programmatic role config
 */
function resolveRoleTitle(slug: string): string {
  // Try sandbox semantic context first
  const semanticContext = getSemanticContext(slug);
  if (semanticContext?.title) {
    return semanticContext.title;
  }

  // Try production programmatic role config
  const programmaticConfig = resolveProgrammaticRole(slug);
  if (programmaticConfig?.label) {
    return programmaticConfig.label;
  }

  // Fallback: format slug to title case
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

/**
 * Convert GraphEdge to RelatedRole with title resolution
 */
function mapGraphEdgeToRelatedRole(edge: GraphEdge): RelatedRole {
  return {
    slug: edge.slug,
    title: resolveRoleTitle(edge.slug),
    combinedScore: edge.combinedScore,
  };
}

/**
 * Convert Discovery Engine result to RelatedRole
 */
function mapDiscoveryResultToRelatedRole(
  result: { slug: string; score: number }
): RelatedRole {
  return {
    slug: result.slug,
    title: resolveRoleTitle(result.slug),
    combinedScore: result.score, // Use overlap score as combinedScore fallback
  };
}

/**
 * Get related roles for a given slug using Knowledge Graph v1
 * Falls back to Discovery Engine v1 if graph is not available
 * 
 * @param slug The role slug to find related roles for
 * @param limit Maximum number of related roles to return (default: 5)
 * @returns Array of RelatedRole objects sorted by combinedScore (descending)
 */
export async function getRelatedRolesForSlug(
  slug: string,
  limit: number = 5
): Promise<RelatedRole[]> {
  try {
    // Try to use Knowledge Graph v1
    const graph = buildKnowledgeGraph({
      limit: limit + 5, // Get extra to account for filtering
      minScore: 0.15, // Minimum combined score threshold
    });

    const graphEdges = getTopRelatedRoles(slug, graph, limit + 5);

    if (graphEdges.length > 0) {
      // Map graph edges to RelatedRole and limit
      return graphEdges
        .slice(0, limit)
        .map(mapGraphEdgeToRelatedRole);
    }

    // Fallback: Use Discovery Engine v1 if graph has no results
    const discoveryResults = findRelatedRolesByOverlap(slug, {
      limit: limit,
      minScore: 0.2, // Minimum overlap score threshold
    });

    if (discoveryResults.length > 0) {
      return discoveryResults.map((result) =>
        mapDiscoveryResultToRelatedRole({
          slug: result.slug,
          score: result.score,
        })
      );
    }

    // No related roles found
    return [];
  } catch (error) {
    // Graceful degradation: try Discovery Engine fallback
    console.warn(
      `[RoleLinking] Error building graph for ${slug}, falling back to Discovery Engine:`,
      error
    );

    try {
      const discoveryResults = findRelatedRolesByOverlap(slug, {
        limit: limit,
        minScore: 0.2,
      });

      return discoveryResults.map((result) =>
        mapDiscoveryResultToRelatedRole({
          slug: result.slug,
          score: result.score,
        })
      );
    } catch (fallbackError) {
      console.error(
        `[RoleLinking] Fallback also failed for ${slug}:`,
        fallbackError
      );
      return [];
    }
  }
}

