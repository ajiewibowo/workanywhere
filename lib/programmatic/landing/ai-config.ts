/**
 * AI Configuration (AI Content Engine v2)
 * 
 * Resolves global AI mode from environment variables.
 * Controls whether the system uses stub or real AI generation.
 */

/**
 * Global AI mode for programmatic landing content generation
 */
export type GlobalAIMode = "off" | "stub" | "ai";

/**
 * Resolve global AI mode from environment variable
 * 
 * Defaults to "stub" if not set or invalid value.
 * 
 * @returns Global AI mode
 */
export function resolveGlobalAIMode(): GlobalAIMode {
  const raw = process.env.PROGRAMMATIC_LANDING_AI_MODE?.toLowerCase().trim();

  if (!raw) return "stub";

  if (raw === "off") return "off";
  if (raw === "ai") return "ai";
  if (raw === "stub") return "stub";

  return "stub";
}

/**
 * Check if AI generation is enabled
 * 
 * @returns true if AI mode is "ai", false otherwise
 */
export function isAIEnabled(): boolean {
  return resolveGlobalAIMode() === "ai";
}

