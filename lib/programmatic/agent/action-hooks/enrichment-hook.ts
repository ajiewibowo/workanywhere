// lib/programmatic/agent/action-hooks/enrichment-hook.ts
// Phase 12 – Enrichment Action Hook V1
// Orkestrasi: Detection → Classification → (optional) LLM Enrichment.
//
// Catatan penting:
// - File ini TIDAK langsung import engine Phase 11 (getEnrichmentForKeyword / saveEnrichment)
//   supaya tidak bikin TypeScript error kalau path berbeda.
// - Sebagai gantinya, fungsi ini menerima dependencies via parameter (dependency injection).
//   Integration/wiring bisa dibuat di file lain yang memanggil hook ini.

import type {
  KeywordData,
  Anomaly,
} from "../detection-engine";
import { detectAnomalies } from "../detection-engine";
import {
  classifyAnomalies,
  shouldEnrich,
  type ClassificationSummary,
} from "../classification-engine";

/**
 * Bentuk dasar result dari Enrichment Engine Phase 11.
 * Dibuat cukup longgar supaya kompatibel dengan implementasi aktual.
 */
export interface EnrichmentResult {
  expertInsight?: {
    id?: string;
    content: string;
    sourcePrompt?: string;
    [key: string]: unknown;
  } | null;
  /**
   * Field lain dari engine Phase 11, dibuat fleksibel.
   */
  [key: string]: unknown;
}

/**
 * Dependencies yang harus disediakan oleh caller (wiring ke Phase 11).
 */
export interface EnrichmentDeps {
  /**
   * Engine utama Phase 11.
   * Wajib ada.
   */
  getEnrichmentForKeyword: (slug: string) => Promise<EnrichmentResult>;

  /**
   * Opsional: storage/caching layer (Supabase).
   * Kalau tidak disediakan, hook hanya return enrichment di memory.
   */
  saveEnrichment?: (slug: string, enrichment: EnrichmentResult) => Promise<void>;
}

/**
 * Output akhir Enrichment Hook untuk 1 slug.
 */
export interface EnrichmentHookResult {
  slug: string;
  anomalies: Anomaly[];
  classification: ClassificationSummary;
  enrichment: EnrichmentResult | null;
  /**
   * "skipped"  → tidak di-enrich (belum perlu / tidak ada issue)
   * "enriched" → enrichment berhasil dijalankan
   */
  source: "skipped" | "enriched";
  /**
   * Penjelasan singkat kenapa skip / error type (kalau ada).
   */
  reason?: string;
}

export interface EnrichmentHookOptions {
  /**
   * Kalau true, Detection & Classification akan log ringkas ke console.
   */
  debug?: boolean;
}

/**
 * ENRICHMENT ACTION HOOK V1
 *
 * Pipeline:
 *  1) detectAnomalies(slug, keywordData)
 *  2) classifyAnomalies(anomalies)
 *  3) if shouldEnrich(classification):
 *        getEnrichmentForKeyword(slug)
 *        saveEnrichment?(slug, enrichment)
 *     else:
 *        skip (fail-open, no error)
 *
 * Behavior:
 *  - Tidak pernah throw ke luar (fail-open).
 *  - Selalu return EnrichmentHookResult yang well-formed.
 */
export async function runEnrichmentHook(
  slug: string,
  keywordData: KeywordData,
  deps: EnrichmentDeps,
  options: EnrichmentHookOptions = {}
): Promise<EnrichmentHookResult> {
  const { debug } = options;

  // 1) DETECTION
  const anomalies = detectAnomalies(slug, keywordData, { debug });

  // 2) CLASSIFICATION
  const classification = classifyAnomalies(anomalies, { debug });

  // 3) Decide: worth enriching?
  if (!shouldEnrich(classification)) {
    if (debug) {
      // eslint-disable-next-line no-console
      console.log("[Agent][Enrichment] skipped (no enrichment needed)", {
        slug,
        severityScore: classification.severityScore,
      });
    }

    return {
      slug,
      anomalies,
      classification,
      enrichment: null,
      source: "skipped",
      reason: "no_enrichment_needed",
    };
  }

  // 4) ENRICHMENT EXECUTION (Phase 11)
  let enrichment: EnrichmentResult | null = null;

  try {
    enrichment = await deps.getEnrichmentForKeyword(slug);

    if (!enrichment) {
      if (debug) {
        // eslint-disable-next-line no-console
        console.log("[Agent][Enrichment] engine returned null/undefined", { slug });
      }

      return {
        slug,
        anomalies,
        classification,
        enrichment: null,
        source: "skipped",
        reason: "engine_returned_empty",
      };
    }
  } catch (err) {
    if (debug) {
      // eslint-disable-next-line no-console
      console.error("[Agent][Enrichment] error calling getEnrichmentForKeyword", {
        slug,
        error:
          err instanceof Error ? err.message : "Unknown error in enrichment engine",
      });
    }

    // Fail-open: jangan lempar error, Agent cukup skip.
    return {
      slug,
      anomalies,
      classification,
      enrichment: null,
      source: "skipped",
      reason: "enrichment_engine_error",
    };
  }

  // 5) OPTIONAL: SAVE TO STORAGE (Supabase) – best-effort
  if (deps.saveEnrichment) {
    try {
      await deps.saveEnrichment(slug, enrichment);
    } catch (err) {
      if (debug) {
        // eslint-disable-next-line no-console
        console.error("[Agent][Enrichment] error saving enrichment", {
          slug,
          error:
            err instanceof Error ? err.message : "Unknown error in saveEnrichment",
        });
      }
      // Jangan fail keseluruhan proses; enrichmentResult tetap dikembalikan.
    }
  }

  if (debug) {
    // eslint-disable-next-line no-console
    console.log("[Agent][Enrichment] enriched", {
      slug,
      hasExpertInsight: Boolean(enrichment?.expertInsight),
    });
  }

  return {
    slug,
    anomalies,
    classification,
    enrichment,
    source: "enriched",
  };
}

