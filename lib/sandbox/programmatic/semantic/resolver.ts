/**
 * Semantic Resolver v1 (Phase 3A - Sandbox)
 * 
 * Functions for resolving semantic context from landing definitions.
 * This module provides a unified interface for accessing semantic information
 * extracted from the landing definitions taxonomy.
 */

import { LANDING_DEFINITIONS } from "../landing/definitions";
import type { LandingDefinition } from "../landing/types";
import type { SemanticContext } from "./types";

/**
 * Get a landing definition by slug
 * Returns undefined if not found
 */
export function getLandingDefinition(
  slug: string
): LandingDefinition | undefined {
  return LANDING_DEFINITIONS.find((def) => def.slug === slug);
}

/**
 * Get semantic context for a given slug
 * Returns null if landing definition not found
 */
export function getSemanticContext(slug: string): SemanticContext | null {
  const def = getLandingDefinition(slug);
  if (!def) {
    return null;
  }

  return {
    slug: def.slug,
    title: def.title,
    keywords: def.keywords ?? [],
    roles: def.filters?.roles ?? [],
    skills: def.filters?.skills ?? [],
    levels: def.filters?.levels ?? [],
    locations: def.filters?.locations ?? [],
    relatedPages: def.related?.pages ?? [],
    relatedRoles: def.related?.roles ?? [],
  };
}

/**
 * List all semantic contexts from all landing definitions
 * Filters out any null results (shouldn't happen, but safe)
 */
export function listAllSemanticContexts(): SemanticContext[] {
  return LANDING_DEFINITIONS.map((def) => getSemanticContext(def.slug)).filter(
    (ctx): ctx is SemanticContext => ctx !== null
  );
}

