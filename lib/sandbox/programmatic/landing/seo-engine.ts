/**
 * SEO Engine (Phase 3E - Sandbox)
 * 
 * Pure functions for translating indexation decisions into robots/meta recommendations.
 * This engine operates entirely in-memory with no side effects.
 * All recommendations are transparent and explainable.
 */

import type { LandingIndexationDecision } from "./indexation-types";
import type {
  SeoEnvMode,
  LandingRobotsConfig,
  LandingSeoSuggestion,
} from "./seo-types";

const DEFAULT_ENV_MODE: SeoEnvMode = "preview";

/**
 * Resolve an arbitrary string to a valid SeoEnvMode
 * 
 * @param raw - Raw environment variable or string value
 * @returns Valid SeoEnvMode, defaults to "preview"
 */
export function resolveSeoEnvMode(raw?: string | null): SeoEnvMode {
  if (raw === "live") {
    return "live";
  }
  if (raw === "off") {
    return "off";
  }
  return DEFAULT_ENV_MODE;
}

/**
 * Map an indexation decision to robots configuration based on environment mode
 * 
 * @param decision - Indexation decision from Indexation Engine
 * @param mode - Environment mode (off/preview/live)
 * @returns Robots configuration
 */
export function mapDecisionToRobots(
  decision: LandingIndexationDecision,
  mode: SeoEnvMode
): LandingRobotsConfig {
  // Mode: "off" - Safety off-switch, never index
  if (mode === "off") {
    return {
      index: false,
      follow: false,
      noarchive: true,
    };
  }

  // Mode: "preview" - Testing mode, always noindex
  if (mode === "preview") {
    return {
      index: false,
      follow: true,
      noarchive: true,
    };
  }

  // Mode: "live" - Use actual indexation decision
  if (decision.status === "noindex") {
    return {
      index: false,
      follow: true,
      noarchive: true,
    };
  }

  // Decision status is "index"
  return {
    index: true,
    follow: true,
    // Optionally set noarchive for low priority pages
    noarchive: decision.priority === "low" ? true : undefined,
  };
}

/**
 * Build a complete SEO suggestion for a landing page
 * 
 * @param decision - Indexation decision from Indexation Engine
 * @param mode - Environment mode
 * @param opts - Optional configuration
 * @returns Complete SEO suggestion
 */
export function buildSeoSuggestionForDecision(
  decision: LandingIndexationDecision,
  mode: SeoEnvMode,
  opts?: { basePath?: string }
): LandingSeoSuggestion {
  const robots = mapDecisionToRobots(decision, mode);
  const basePath = opts?.basePath ?? "/landing";
  const canonicalPath = `${basePath}/${decision.slug}`;

  // Build human-readable note
  let note = "";
  if (mode === "off") {
    note = "OFF mode – Safety off-switch active, never indexing";
  } else if (mode === "preview") {
    note = "PREVIEW mode – Always noindex, decisions only for inspection";
  } else {
    // Live mode
    if (decision.status === "index") {
      const priorityLabel =
        decision.priority === "high"
          ? "High"
          : decision.priority === "medium"
            ? "Medium"
            : "Low";
      note = `INDEX (${priorityLabel} priority, live mode)`;
    } else {
      note = `NOINDEX (${decision.priority} priority, live mode)`;
    }
  }

  return {
    slug: decision.slug,
    mode,
    robots,
    canonicalPath,
    sitemapSegment: "landing",
    note,
  };
}

