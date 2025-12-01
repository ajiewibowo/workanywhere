/**
 * SEO Types (Phase 3E - Sandbox)
 * 
 * Types for SEO integration playbook and robots/meta recommendations.
 * These types represent the structure of SEO suggestions based on indexation decisions.
 */

/**
 * Environment mode for SEO integration
 * - "off": Safety off-switch, never rely on indexation engine
 * - "preview": Testing mode, always noindex
 * - "live": Production mode, use indexation decisions
 */
export type SeoEnvMode = "off" | "preview" | "live";

/**
 * Robots configuration compatible with Next.js Metadata["robots"]
 */
export interface LandingRobotsConfig {
  index: boolean;
  follow: boolean;
  noarchive?: boolean;
}

/**
 * Complete SEO suggestion for a landing page
 */
export interface LandingSeoSuggestion {
  slug: string;
  mode: SeoEnvMode;
  robots: LandingRobotsConfig;
  canonicalPath?: string;
  sitemapSegment?: string;
  note: string;
}

