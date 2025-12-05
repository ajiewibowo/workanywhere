// lib/programmatic/ai-enrichment/index.ts

import { EnrichmentContext, buildEnrichmentContextFromKeywordSlug } from "./context";
import { detectThinContent, ThinContentFlags } from "./detectors/thinContentDetector";
import { ExpertInsightBlock, generateExpertInsightBlock } from "./blocks/expertInsightBlock";
import { getStoredEnrichment, saveEnrichment } from "./storage";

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
  // STEP 1 — cek storage Supabase dulu
  const cached = await getStoredEnrichment(slug);

  if (cached) {
    console.log(
      `[EnrichmentEngine] CACHE-HIT slug="${slug}" lastGenerated="${cached.last_generated_at}"`
    );
    return {
      context: cached.context as EnrichmentContext,
      flags: cached.flags as ThinContentFlags,
      expertInsight: cached.expert_insight
        ? {
            id: `expert_insight_${slug}`,
            type: "expert_insight" as const,
            content: cached.expert_insight,
            sourcePrompt: "[source=cached]",
          }
        : null,
    };
  }

  console.log(`[EnrichmentStorage] CACHE-MISS slug="${slug}", generating new enrichment…`);

  // STEP 2 — build context
  const context = buildEnrichmentContextFromKeywordSlug({ slug });

  // STEP 3 — thin-content detection
  const flags = detectThinContent(context);

  // STEP 4 — generate LLM insight
  // Strategi sederhana:
  // - Kalau semuanya tipis / kosong, kita tetap generate 1 ExpertInsight placeholder
  //   supaya pipeline Phase 11 bisa dites end-to-end nanti.
  const shouldGenerateExpertInsight =
    flags.overviewThin || flags.faqThin || flags.genericContent || flags.weakSections.length > 0;

  const expertInsight = shouldGenerateExpertInsight
    ? await generateExpertInsightBlock(context)
    : null;

  // STEP 5 — save to Supabase
  if (expertInsight) {
    await saveEnrichment({
      slug,
      expert_insight: expertInsight.content,
      flags,
      context,
    });
  }

  // STEP 6 — return unified shape
  return {
    context,
    flags,
    expertInsight,
  };
}
