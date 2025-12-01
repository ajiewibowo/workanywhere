/**
 * Feature flag helper for Programmatic Ranking Engine versions
 * Controls which ranking algorithm is used for role pages
 */

/**
 * Checks if V5 ranking engine should be used
 * @returns true if PROGRAMMATIC_RANKING_VERSION env var is set to "V5", false otherwise
 */
export function isV5(): boolean {
  return process.env.PROGRAMMATIC_RANKING_VERSION === "V5";
}

/**
 * Gets the current ranking version string
 * @returns "V5" if enabled, "V4" otherwise
 */
export function getRankingVersion(): "V4" | "V5" {
  return isV5() ? "V5" : "V4";
}

