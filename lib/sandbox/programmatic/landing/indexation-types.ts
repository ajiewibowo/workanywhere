/**
 * Indexation Types (Phase 3D - Sandbox)
 * 
 * Types for SEO indexation decisions and quality gating.
 * These types represent the structure of indexation decisions made by the Indexation Engine v1.
 */

import type { LandingContentTier } from "./content-types";

/**
 * SEO indexation status
 */
export type IndexStatus = "index" | "noindex";

/**
 * SEO priority level
 */
export type IndexPriority = "high" | "medium" | "low";

/**
 * Input parameters for indexation decision
 */
export interface LandingIndexationInput {
  slug: string;
  qualityScore: number;
  tier: LandingContentTier;
  linkCount: number;
  // optional simulated signals
  jobCount?: number;
  popularityScore?: number;
}

/**
 * Complete indexation decision with reasoning
 */
export interface LandingIndexationDecision {
  slug: string;
  status: IndexStatus;
  priority: IndexPriority;
  tier: LandingContentTier;
  qualityScore: number;
  linkCount: number;
  jobCount?: number;
  popularityScore?: number;
  reasons: string[];
}

