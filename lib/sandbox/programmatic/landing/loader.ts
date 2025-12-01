/**
 * Landing Loader (Phase 3A - Sandbox)
 * 
 * Pure functions for loading and querying landing definitions.
 * These functions are read-only and work with the static definitions array.
 */

import { LANDING_DEFINITIONS } from "./definitions";
import type { LandingDefinition, LandingType } from "./types";

/**
 * Get a landing definition by slug
 * Returns null if not found
 */
export function getLandingBySlug(slug: string): LandingDefinition | null {
  return LANDING_DEFINITIONS.find((landing) => landing.slug === slug) || null;
}

/**
 * Get all landing definitions
 * Returns array of all defined landing pages
 */
export function listLandingPages(): LandingDefinition[] {
  return LANDING_DEFINITIONS;
}

/**
 * Get all landing definitions of a specific type
 */
export function getLandingsByType(type: LandingType): LandingDefinition[] {
  return LANDING_DEFINITIONS.filter((landing) => landing.type === type);
}

/**
 * Get all landing slugs
 * Useful for generating sitemaps or navigation
 */
export function getAllLandingSlugs(): string[] {
  return LANDING_DEFINITIONS.map((landing) => landing.slug);
}

/**
 * Check if a landing page exists for a given slug
 */
export function landingExists(slug: string): boolean {
  return LANDING_DEFINITIONS.some((landing) => landing.slug === slug);
}

