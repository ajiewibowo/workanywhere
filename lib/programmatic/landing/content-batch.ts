/**
 * Content Batch Helper (AI Content Engine v2 - Step 7)
 * 
 * Batch processing utilities for bulk AI content generation.
 * Handles candidate selection, bulk generation, and statistics aggregation.
 */

import { listLandingPages } from "@/lib/sandbox/programmatic/landing/loader";
import {
  fetchAllLandingContentRows,
  fetchLandingContentRow,
} from "./content-repo";
import type { LandingDefinition } from "@/lib/sandbox/programmatic/landing/types";
import { getOrGenerateLandingContent } from "./content-service";
import { resolveGlobalAIMode } from "./ai-config";

/**
 * Batch generation strategy
 */
export type BatchStrategy = "fill-missing" | "upgrade-low-tier";

/**
 * Candidate for batch generation
 */
export interface BatchCandidate {
  slug: string;
  action: "create" | "upgrade";
  definition: LandingDefinition;
  existingTier?: string | null;
}

/**
 * Options for bulk generation
 */
export interface BulkGenerationOptions {
  strategy: BatchStrategy;
  limit?: number; // default 3-5
  reason?: string; // "bulk-fill-missing" | "bulk-upgrade-low-tier"
}

/**
 * Result of bulk generation run
 */
export interface BulkGenerationResult {
  strategy: BatchStrategy;
  limit: number;
  processed: number;
  created: number;
  upgraded: number;
  skipped: number;
  errors: number;
  tokensInputTotal: number;
  tokensOutputTotal: number;
  items: Array<{
    slug: string;
    action: "create" | "upgrade" | "skip";
    tier?: string;
    qualityScore?: number;
    tokensInput?: number;
    tokensOutput?: number;
    error?: string;
  }>;
}

/**
 * Select landing page candidates for batch generation
 * 
 * @param strategy - Batch strategy ("fill-missing" or "upgrade-low-tier")
 * @param limit - Maximum number of candidates to return
 * @returns Array of batch candidates
 */
export async function selectLandingCandidates(
  strategy: BatchStrategy,
  limit: number
): Promise<BatchCandidate[]> {
  const definitions = listLandingPages(); // sandbox definitions
  const rows = await fetchAllLandingContentRows();
  const bySlug = new Map(rows.map((row) => [row.slug, row]));

  const candidates: BatchCandidate[] = [];

  for (const def of definitions) {
    const row = bySlug.get(def.slug);
    if (!row) {
      // no content yet → candidate for "create"
      if (strategy === "fill-missing" || strategy === "upgrade-low-tier") {
        candidates.push({
          slug: def.slug,
          action: "create",
          definition: def,
          existingTier: null,
        });
      }
      continue;
    }

    const tier = row.tier ?? null;

    if (strategy === "upgrade-low-tier") {
      // example: upgrade tier3/tier4 only
      if (tier === "tier3" || tier === "tier4") {
        candidates.push({
          slug: def.slug,
          action: "upgrade",
          definition: def,
          existingTier: tier,
        });
      }
    }
  }

  // limit
  return candidates.slice(0, limit);
}

/**
 * Run bulk generation for selected candidates
 * 
 * @param options - Bulk generation options
 * @returns Bulk generation result with statistics
 */
export async function runBulkGeneration(
  options: BulkGenerationOptions
): Promise<BulkGenerationResult> {
  const strategy = options.strategy;
  const limit = options.limit ?? 3; // small default batch
  const reason =
    (options.reason as "bulk" | undefined) ??
    ("bulk" as const);

  const globalMode = resolveGlobalAIMode(); // "off" | "stub" | "ai"

  // If AI is "off" → bail out early, no API calls
  if (globalMode === "off") {
    return {
      strategy,
      limit,
      processed: 0,
      created: 0,
      upgraded: 0,
      skipped: 0,
      errors: 0,
      tokensInputTotal: 0,
      tokensOutputTotal: 0,
      items: [],
    };
  }

  const candidates = await selectLandingCandidates(strategy, limit);

  const result: BulkGenerationResult = {
    strategy,
    limit,
    processed: 0,
    created: 0,
    upgraded: 0,
    skipped: 0,
    errors: 0,
    tokensInputTotal: 0,
    tokensOutputTotal: 0,
    items: [],
  };

  for (const candidate of candidates) {
    try {
      result.processed += 1;

      const mode =
        candidate.action === "create"
          ? ("generate-if-missing" as const)
          : ("force-regenerate" as const);

      const content = await getOrGenerateLandingContent(candidate.definition, {
        mode,
        reason,
      });

      // getOrGenerateLandingContent should have already written to DB in these modes.
      // Fetch the row to get token counts
      const row = await fetchLandingContentRow(candidate.slug);
      const tokensIn = row?.tokens_input ?? 0;
      const tokensOut = row?.tokens_output ?? 0;

      result.tokensInputTotal += tokensIn;
      result.tokensOutputTotal += tokensOut;

      if (candidate.action === "create") {
        result.created += 1;
      } else {
        result.upgraded += 1;
      }

      result.items.push({
        slug: candidate.slug,
        action: candidate.action,
        tier: content.tier,
        qualityScore: content.qualityScore,
        tokensInput: tokensIn,
        tokensOutput: tokensOut,
      });
    } catch (error: any) {
      console.error("[AI-CONTENT] bulk generation error for", candidate.slug, error);
      result.errors += 1;
      result.items.push({
        slug: candidate.slug,
        action: "skip",
        error: error?.message ?? String(error),
      });
    }
  }

  return result;
}

