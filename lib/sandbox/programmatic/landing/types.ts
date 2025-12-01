/**
 * Landing Definition Types (Phase 3A - Sandbox)
 * 
 * Types for defining landing page configurations in the programmatic SEO system.
 */

export type LandingType = "skill" | "role" | "stack" | "industry" | "seniority";

export type AIContentMode = "full" | "medium" | "safe";

export interface LandingFilters {
  roles?: string[];
  skills?: string[];
  levels?: string[];
  locations?: string[];
}

export interface LandingRelated {
  pages?: string[]; // Array of landing page slugs
  roles?: string[]; // Array of role names/slugs
}

export interface LandingAIConfig {
  mode: AIContentMode; // Placeholder for later phases
}

export interface LandingDefinition {
  slug: string;
  type: LandingType;
  title: string;
  description: string;
  keywords: string[];
  filters: LandingFilters;
  related: LandingRelated;
  ai: LandingAIConfig;
}

