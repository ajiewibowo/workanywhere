// lib/programmatic/agent/run-enrichment-for-slug.ts
// Phase 12 – Helper runner untuk 1 slug
// Orkestrasi siap pakai: Detection → Classification → Enrichment (Phase 11)

import type { KeywordData } from "./detection-engine";
import type { EnrichmentHookResult } from "./action-hooks/enrichment-hook";
import { runEnrichmentHook } from "./action-hooks/enrichment-hook";

// ⛳️ IMPORTANT:
// SESUAIKAN path import di bawah ini dengan struktur project lo.
import { getEnrichmentForKeyword } from "../ai-enrichment";
import { saveEnrichment } from "../ai-enrichment/storage";
import type { EnrichmentResult as Phase11EnrichmentResult } from "../ai-enrichment";

/**
 * Opsi tambahan untuk runner.
 */
export interface RunEnrichmentOptions {
  /**
   * Kalau true → log detail pipeline ke console.
   */
  debug?: boolean;
  /**
   * Kalau false → tidak memanggil saveEnrichment, hanya in-memory result.
   * Default: true.
   */
  persist?: boolean;
}

/**
 * Adapt Phase 11 EnrichmentResult ke format yang diharapkan hook.
 */
function adaptEnrichmentResult(
  phase11Result: Phase11EnrichmentResult
): import("./action-hooks/enrichment-hook").EnrichmentResult {
  return {
    expertInsight: phase11Result.expertInsight
      ? {
          id: phase11Result.expertInsight.id,
          content: phase11Result.expertInsight.content,
          sourcePrompt: phase11Result.expertInsight.sourcePrompt,
        }
      : null,
    context: phase11Result.context,
    flags: phase11Result.flags,
  };
}

/**
 * Adapt saveEnrichment signature untuk hook.
 */
async function adaptSaveEnrichment(
  slug: string,
  enrichment: import("./action-hooks/enrichment-hook").EnrichmentResult
): Promise<void> {
  // Extract expertInsight content untuk saveEnrichment
  const expertInsightContent =
    enrichment.expertInsight?.content ?? "";
  
  if (!expertInsightContent) {
    // Tidak ada content, skip save
    return;
  }

  // Extract flags dan context dari enrichment result
  const flags = (enrichment.flags as Record<string, unknown>) ?? {};
  const context = (enrichment.context as Record<string, unknown>) ?? {};

  await saveEnrichment({
    slug,
    expert_insight: expertInsightContent,
    flags,
    context,
  });
}

/**
 * Helper utama: jalanin full pipeline enrichment untuk 1 slug.
 *
 * Usage contoh (di sandbox / script dev):
 *
 *   const keyword = getKeywordData("remote-product-manager");
 *   const keywordData = adaptKeywordToKeywordData(keyword);
 *   const result = await runEnrichmentForSlug(keyword.slug, keywordData);
 *   console.log(result);
 */
export async function runEnrichmentForSlug(
  slug: string,
  keywordData: KeywordData,
  options: RunEnrichmentOptions = {}
): Promise<EnrichmentHookResult> {
  const { debug = false, persist = true } = options;

  const deps = {
    getEnrichmentForKeyword: async (slug: string) => {
      const result = await getEnrichmentForKeyword(slug);
      return adaptEnrichmentResult(result);
    },
    saveEnrichment: persist ? adaptSaveEnrichment : undefined,
  };

  const result = await runEnrichmentHook(slug, keywordData, deps, { debug });

  if (debug) {
    // eslint-disable-next-line no-console
    console.log("[Agent][Runner][SingleSlug]", {
      slug,
      source: result.source,
      reason: result.reason,
      anomalies: result.anomalies.map((a) => a.type),
      severityScore: result.classification.severityScore,
      hasExpertInsight: Boolean(result.enrichment?.expertInsight),
    });
  }

  return result;
}

