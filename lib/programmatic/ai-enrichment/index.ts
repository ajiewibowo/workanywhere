// lib/programmatic/ai-enrichment/index.ts

import { EnrichmentContext, buildEnrichmentContextFromKeywordSlug } from "./context";
import { detectThinContent, ThinContentFlags } from "./detectors/thinContentDetector";
import { ExpertInsightBlock, generateExpertInsightBlock } from "./blocks/expertInsightBlock";

export type EnrichmentResult = {
  context: EnrichmentContext;
  flags: ThinContentFlags;
  expertInsight: ExpertInsightBlock | null;
};

/**
 * Entry point aman untuk Phase 11.
 *
 * NOTE:
 * - V1 ini masih pakai EnrichmentContext dummy (belum wired ke dictionary asli).
 * - generateExpertInsightBlock masih mengembalikan placeholder content.
 * - Tidak ada call LLM di tahap ini, jadi aman dipakai di dev / sandbox.
 */
export async function getEnrichmentForKeyword(slug: string): Promise<EnrichmentResult> {
  const context = buildEnrichmentContextFromKeywordSlug({ slug });
  const flags = detectThinContent(context);

  // Strategi sederhana:
  // - Kalau semuanya tipis / kosong, kita tetap generate 1 ExpertInsight placeholder
  //   supaya pipeline Phase 11 bisa dites end-to-end nanti.
  const shouldGenerateExpertInsight =
    flags.overviewThin || flags.faqThin || flags.genericContent || flags.weakSections.length > 0;

  const expertInsight = shouldGenerateExpertInsight
    ? await generateExpertInsightBlock(context)
    : null;

  return {
    context,
    flags,
    expertInsight,
  };
}
