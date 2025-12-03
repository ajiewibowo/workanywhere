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
 * Related role result for production use (Enhanced v2)
 */
export interface RelatedRole {
  slug: string;
  title: string;
  combinedScore: number;
  sharedSkills: string[]; // v2: Shared skills between roles
  reason: string; // v2: Human-readable explanation of similarity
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
 * Calculate shared skills between two roles
 * Returns array of lowercase normalized skills that appear in both
 */
function calculateSharedSkills(sourceSlug: string, targetSlug: string): string[] {
  const sourceContext = getSemanticContext(sourceSlug);
  const targetContext = getSemanticContext(targetSlug);

  if (!sourceContext || !targetContext) {
    return [];
  }

  const sourceSkills = new Set(sourceContext.skills.map((s) => s.toLowerCase()));
  const targetSkills = new Set(targetContext.skills.map((s) => s.toLowerCase()));

  return [...sourceSkills].filter((skill) => targetSkills.has(skill));
}

/**
 * Generate human-readable reason for role similarity
 * Based on shared skills and similarity score
 */
function generateReason(
  sharedSkills: string[],
  combinedScore: number,
  sourceSlug: string,
  targetSlug: string
): string {
  // If we have shared skills, use them
  if (sharedSkills.length > 0) {
    const topSkills = sharedSkills.slice(0, 3);
    if (topSkills.length === 1) {
      return `Both roles focus on ${topSkills[0]}.`;
    } else if (topSkills.length === 2) {
      return `Both roles use ${topSkills[0]} and ${topSkills[1]}.`;
    } else {
      return `Shared expertise in ${topSkills[0]}, ${topSkills[1]}, and ${topSkills[2]}.`;
    }
  }

  // Fallback based on score
  if (combinedScore > 0.5) {
    return "Similar technical requirements and responsibilities.";
  } else if (combinedScore > 0.3) {
    return "Overlapping skill sets and career paths.";
  } else {
    return "Related seniority and domain expertise.";
  }
}

/**
 * Convert GraphEdge to RelatedRole with title resolution (Enhanced v2)
 */
function mapGraphEdgeToRelatedRole(
  sourceSlug: string,
  edge: GraphEdge
): RelatedRole {
  const sharedSkills = calculateSharedSkills(sourceSlug, edge.slug);
  const reason = generateReason(sharedSkills, edge.combinedScore, sourceSlug, edge.slug);

  return {
    slug: edge.slug,
    title: resolveRoleTitle(edge.slug),
    combinedScore: edge.combinedScore,
    sharedSkills,
    reason,
  };
}

/**
 * Convert Discovery Engine result to RelatedRole (Enhanced v2)
 */
function mapDiscoveryResultToRelatedRole(
  sourceSlug: string,
  result: { slug: string; score: number; overlappingSkills?: string[] }
): RelatedRole {
  // Use overlappingSkills from discovery result if available, otherwise calculate
  const sharedSkills = result.overlappingSkills ?? calculateSharedSkills(sourceSlug, result.slug);
  const reason = generateReason(sharedSkills, result.score, sourceSlug, result.slug);

  return {
    slug: result.slug,
    title: resolveRoleTitle(result.slug),
    combinedScore: result.score, // Use overlap score as combinedScore fallback
    sharedSkills,
    reason,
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
        .map((edge) => mapGraphEdgeToRelatedRole(slug, edge));
    }

    // Fallback: Use Discovery Engine v1 if graph has no results
    const discoveryResults = findRelatedRolesByOverlap(slug, {
      limit: limit,
      minScore: 0.2, // Minimum overlap score threshold
    });

    if (discoveryResults.length > 0) {
      return discoveryResults.map((result) =>
        mapDiscoveryResultToRelatedRole(slug, {
          slug: result.slug,
          score: result.score,
          overlappingSkills: result.overlappingSkills,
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
        mapDiscoveryResultToRelatedRole(slug, {
          slug: result.slug,
          score: result.score,
          overlappingSkills: result.overlappingSkills,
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

