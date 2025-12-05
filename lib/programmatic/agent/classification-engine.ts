// lib/programmatic/agent/classification-engine.ts
// Phase 12 – Classification Engine V1
// Mengubah anomaly list → kategori intent untuk Autonomous SEO Agent.

import type {
  Anomaly,
  AnomalyType,
  AnomalySeverity,
} from "./detection-engine";

export interface ClassificationFlags {
  /**
   * Konten terlalu dangkal / kurang depth.
   */
  contentDepth: boolean;
  /**
   * Struktur konten kurang lengkap (sections/subqueries/FAQ).
   */
  structure: boolean;
  /**
   * Butuh refresh karena outdated atau lastUpdatedISO bermasalah.
   */
  freshness: boolean;
  /**
   * Kandidat kuat untuk enrichment LLM (Phase 11).
   */
  enrichmentNeeded: boolean;
  /**
   * Placeholder untuk future: readability / UX (typography, pacing).
   * V1 bisa tetap false.
   */
  uxReadability: boolean;
}

export interface ClassificationSummary {
  /**
   * Ada anomaly sama sekali?
   */
  hasAny: boolean;
  /**
   * Skor kasar dari 0–? berbasis severity.
   * Cocok untuk prioritas scanning / batching nanti.
   */
  severityScore: number;
  /**
   * Flags kategori utama.
   */
  flags: ClassificationFlags;
  /**
   * Ringkasan per anomaly type (count + maxSeverity).
   */
  byType: Partial<
    Record<
      AnomalyType,
      {
        count: number;
        maxSeverity: AnomalySeverity;
      }
    >
  >;
}

export interface ClassificationOptions {
  /**
   * Kalau true → log ringkas untuk debug.
   */
  debug?: boolean;
}

/**
 * Mapping anomaly → dampak ke kategori.
 *
 * V1 dibuat simple & deterministic. Nanti kalau perlu bisa di-tune.
 */
const CATEGORY_MAPPING: Record<
  AnomalyType,
  Partial<ClassificationFlags>
> = {
  thin_overview: {
    contentDepth: true,
    enrichmentNeeded: true,
  },
  thin_problems: {
    contentDepth: true,
    structure: true,
    enrichmentNeeded: true,
  },
  thin_skills: {
    contentDepth: true,
    enrichmentNeeded: true,
  },
  missing_subqueries: {
    structure: true,
    enrichmentNeeded: true,
  },
  faq_weak: {
    enrichmentNeeded: true,
    structure: true,
  },
  missing_brand_context: {
    enrichmentNeeded: true,
  },
  freshness_outdated: {
    freshness: true,
    enrichmentNeeded: true,
  },
};

/**
 * Hitung ringkasan per-type:
 * - berapa kali muncul
 * - severity maksimum
 */
function buildPerTypeSummary(
  anomalies: Anomaly[]
): ClassificationSummary["byType"] {
  const byType: ClassificationSummary["byType"] = {};

  for (const anomaly of anomalies) {
    const existing = byType[anomaly.type];
    if (!existing) {
      byType[anomaly.type] = {
        count: 1,
        maxSeverity: anomaly.severity,
      };
    } else {
      existing.count += 1;
      if (anomaly.severity > existing.maxSeverity) {
        existing.maxSeverity = anomaly.severity;
      }
    }
  }

  return byType;
}

/**
 * Agregasi severity jadi 1 skor sederhana.
 * - severity 1 → +1
 * - severity 2 → +3
 * - severity 3 → +5
 */
function aggregateSeverityScore(anomalies: Anomaly[]): number {
  let score = 0;

  for (const anomaly of anomalies) {
    switch (anomaly.severity) {
      case 1:
        score += 1;
        break;
      case 2:
        score += 3;
        break;
      case 3:
        score += 5;
        break;
      default:
        // no-op
        break;
    }
  }

  return score;
}

/**
 * CLASSIFICATION ENGINE V1
 *
 * Input:
 *  - anomalies: list dari Detection Engine
 *
 * Output:
 *  - ClassificationSummary (flags + severity + per-type breakdown)
 */
export function classifyAnomalies(
  anomalies: Anomaly[],
  options: ClassificationOptions = {}
): ClassificationSummary {
  const flags: ClassificationFlags = {
    contentDepth: false,
    structure: false,
    freshness: false,
    enrichmentNeeded: false,
    uxReadability: false, // V1 belum ada anomaly UX spesifik
  };

  // 1) Per-type summary
  const byType = buildPerTypeSummary(anomalies);

  // 2) Apply category mapping
  for (const anomaly of anomalies) {
    const mapping = CATEGORY_MAPPING[anomaly.type];
    if (!mapping) continue;

    if (mapping.contentDepth) {
      flags.contentDepth = true;
    }
    if (mapping.structure) {
      flags.structure = true;
    }
    if (mapping.freshness) {
      flags.freshness = true;
    }
    if (mapping.enrichmentNeeded) {
      flags.enrichmentNeeded = true;
    }
    if (mapping.uxReadability) {
      flags.uxReadability = true;
    }
  }

  const severityScore = aggregateSeverityScore(anomalies);
  const hasAny = anomalies.length > 0;

  const summary: ClassificationSummary = {
    hasAny,
    severityScore,
    flags,
    byType,
  };

  if (options.debug) {
    // eslint-disable-next-line no-console
    console.log("[Agent][Classification]", {
      anomalies: anomalies.map((a) => a.type),
      severityScore,
      flags,
    });
  }

  return summary;
}

/**
 * Helper kecil kalau lo mau cek "worth enriching?" secara cepat.
 *
 * Contoh penggunaan:
 *  const classification = classifyAnomalies(anomalies);
 *  if (shouldEnrich(classification)) { ... }
 */
export function shouldEnrich(summary: ClassificationSummary): boolean {
  // V1 rule simple:
  // - butuh enrichmentNeeded flag
  // - dan severityScore minimal 3 (ada issue beneran)
  return summary.flags.enrichmentNeeded && summary.severityScore >= 3;
}

