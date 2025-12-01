/**
 * Content Service (AI Content Engine v2)
 * 
 * Main service layer for getting or generating landing content.
 * Handles three modes: read-only, generate-if-missing, and force-regenerate.
 * 
 * TODO: Add logging/Discord notifications in a later phase
 * TODO: Integrate with worker/cron jobs in a later phase
 */

// TODO: Move LandingDefinition to a shared location (lib/programmatic/landing/types.ts)
// For now, importing from sandbox with clear note that this is BE-only usage
import type { LandingDefinition } from "@/lib/sandbox/programmatic/landing/types";
import type {
  LandingContent,
  LandingContentTier,
  LandingContentSection,
  LandingFAQItem,
} from "./content-types";
import {
  estimateLandingContentQuality,
  computeLandingContentHash,
  decideLandingTier,
} from "@/lib/sandbox/programmatic/landing/quality";
import { wordCount } from "@/lib/content/textQuality";
import {
  fetchLandingContentRow,
  upsertLandingContentRow,
  type LandingContentRow,
} from "./content-repo";
import { generateLandingContent } from "./content-generator";
import { resolveGlobalAIMode } from "./ai-config";

/**
 * Mode for getting landing content
 */
export type GetMode =
  | "read-only"
  | "generate-if-missing"
  | "force-regenerate";

/**
 * Options for getting landing content
 */
export interface GetLandingContentOptions {
  mode?: GetMode;
  reason?: "initial" | "manual" | "bulk" | "quality-improve";
  // Future fields: jobCount, popularityScore, etc.
}

/**
 * Compute total word count from landing content
 */
function computeWordCount(content: {
  intro: string;
  sections: LandingContentSection[];
  faqs: LandingFAQItem[];
}): number {
  const introWords = wordCount(content.intro);
  const sectionsWords = content.sections.reduce(
    (sum, section) => sum + wordCount(section.title) + wordCount(section.body),
    0
  );
  const faqsWords = content.faqs.reduce(
    (sum, faq) => sum + wordCount(faq.question) + wordCount(faq.answer),
    0
  );

  return introWords + sectionsWords + faqsWords;
}

/**
 * Map database row to LandingContent object
 */
function mapRowToContent(row: LandingContentRow): LandingContent {
  return {
    slug: row.slug,
    intro: row.content_json.intro,
    sections: row.content_json.sections,
    faqs: row.content_json.faqs,
    tier: row.tier as LandingContentTier,
    mode: row.content_json.mode,
    qualityScore: row.quality_score,
    hash: row.hash,
    generatedAt: row.content_json.generatedAt,
    source: row.content_json.source,
  };
}

/**
 * Build LandingContent object from generated result
 */
function buildLandingContent(
  def: LandingDefinition,
  generated: {
    intro: string;
    sections: LandingContentSection[];
    faqs: LandingFAQItem[];
    model: string;
    tokensInput: number;
    tokensOutput: number;
  },
  source: "stub" | "ai" | "mixed"
): LandingContent {
  // Compute quality metrics
  const qualityScore = estimateLandingContentQuality({
    intro: generated.intro,
    sections: generated.sections,
    faqs: generated.faqs,
    // TODO: Add jobCount and popularityScore when available
  });

  const tier = decideLandingTier(qualityScore);

  const hash = computeLandingContentHash({
    slug: def.slug,
    intro: generated.intro,
    sections: generated.sections,
    faqs: generated.faqs,
  });

  const word_count = computeWordCount({
    intro: generated.intro,
    sections: generated.sections,
    faqs: generated.faqs,
  });

  return {
    slug: def.slug,
    intro: generated.intro,
    sections: generated.sections,
    faqs: generated.faqs,
    tier,
    mode: def.ai.mode,
    qualityScore,
    hash,
    generatedAt: new Date().toISOString(),
    source,
  };
}

/**
 * Get or generate landing content based on mode
 * 
 * Modes:
 * - "read-only": Fetch from DB if exists, otherwise return stub in-memory only (no DB write)
 * - "generate-if-missing": Fetch from DB if exists, otherwise generate and save to DB
 * - "force-regenerate": Always generate new content and save to DB (overwrites existing)
 * 
 * @param def - Landing definition to get/generate content for
 * @param options - Options including mode and reason
 * @returns Landing content object
 */
export async function getOrGenerateLandingContent(
  def: LandingDefinition,
  options: GetLandingContentOptions = {}
): Promise<LandingContent> {
  const mode = options.mode ?? "read-only";
  const reason = options.reason ?? "initial";

  // Try to fetch existing content from DB
  const existingRow = await fetchLandingContentRow(def.slug);

  // Mode: read-only
  if (mode === "read-only") {
    if (existingRow) {
      return mapRowToContent(existingRow);
    }

    // If not in DB, generate stub in-memory only (no DB write)
    const globalMode = resolveGlobalAIMode();
    const effectiveMode: "stub" | "ai" = globalMode === "ai" ? "ai" : "stub";
    const generated = await generateLandingContent(def, effectiveMode);
    return buildLandingContent(def, generated, effectiveMode === "ai" ? "ai" : "stub");
  }

  // Mode: generate-if-missing
  if (mode === "generate-if-missing") {
    if (existingRow) {
      return mapRowToContent(existingRow);
    }

    // Resolve AI mode
    const globalMode = resolveGlobalAIMode();
    let effectiveMode: "stub" | "ai" = "stub";
    if (globalMode === "ai") {
      effectiveMode = "ai";
    } else {
      effectiveMode = "stub";
    }

    // Generate new content
    const generated = await generateLandingContent(def, effectiveMode);
    const content = buildLandingContent(def, generated, effectiveMode === "ai" ? "ai" : "stub");

    // Save to DB
    await upsertLandingContentRow({
      slug: def.slug,
      content_json: content,
      tier: content.tier,
      quality_score: content.qualityScore,
      hash: content.hash,
      word_count: computeWordCount({
        intro: content.intro,
        sections: content.sections,
        faqs: content.faqs,
      }),
      model: generated.model,
      source: effectiveMode === "ai" ? "ai" : "stub",
      status: "active",
      tokens_input: generated.tokensInput,
      tokens_output: generated.tokensOutput,
      cost_cents_estimate: null,
      last_regen_reason: reason,
    });

    return content;
  }

  // Mode: force-regenerate
  if (mode === "force-regenerate") {
    // Resolve AI mode
    const globalMode = resolveGlobalAIMode();
    let effectiveMode: "stub" | "ai" = "stub";
    if (globalMode === "ai") {
      effectiveMode = "ai";
    } else {
      effectiveMode = "stub";
    }

    // Always generate new content
    const generated = await generateLandingContent(def, effectiveMode);
    const content = buildLandingContent(def, generated, effectiveMode === "ai" ? "ai" : "stub");

    // Save to DB (overwrites existing)
    await upsertLandingContentRow({
      slug: def.slug,
      content_json: content,
      tier: content.tier,
      quality_score: content.qualityScore,
      hash: content.hash,
      word_count: computeWordCount({
        intro: content.intro,
        sections: content.sections,
        faqs: content.faqs,
      }),
      model: generated.model,
      source: effectiveMode === "ai" ? "ai" : "stub",
      status: "active",
      tokens_input: generated.tokensInput,
      tokens_output: generated.tokensOutput,
      cost_cents_estimate: null,
      last_regen_reason: reason,
    });

    return content;
  }

  // This should never happen, but TypeScript needs exhaustive check
  throw new Error(`Unknown mode: ${mode}`);
}

