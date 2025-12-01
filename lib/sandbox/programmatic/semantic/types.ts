/**
 * Semantic Context Types (Phase 3A - Sandbox)
 * 
 * Types for semantic context representation extracted from landing definitions.
 */

export interface SemanticContext {
  slug: string;
  title: string;
  keywords: string[];

  roles: string[];
  skills: string[];
  levels: string[];
  locations: string[];

  relatedPages: string[];
  relatedRoles: string[];
}

