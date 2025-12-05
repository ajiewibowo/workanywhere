// lib/programmatic/agent/detection-engine.ts
// Phase 12 – Detection Engine V1
// Rule-based anomaly detector for programmatic role pages.

/**
 * NOTE:
 * - Tipe KeywordData dibuat sebagai subset dari struktur nyata.
 * - Kalau di project sudah ada tipe yang lebih lengkap,
 *   lo bisa ganti KeywordData dengan tipe existing (structural compatible).
 */
export interface KeywordData {
  slug: string;
  overview: string;
  problems: string[];
  getting_started: string[];
  core_skills: string[];
  typical_titles: string[];
  ai_subqueries: string[];
  faq_questions: string[];
  faq_answers: string[];
  brand_context?: string | null;
  lastUpdatedISO?: string | null;
}

export type AnomalyType =
  | "thin_overview"
  | "thin_problems"
  | "thin_skills"
  | "missing_subqueries"
  | "faq_weak"
  | "missing_brand_context"
  | "freshness_outdated";

export type AnomalySeverity = 1 | 2 | 3;

export interface Anomaly {
  type: AnomalyType;
  severity: AnomalySeverity;
  message: string;
  meta?: Record<string, unknown>;
}

export interface DetectionOptions {
  /**
   * Kalau true, akan log ringkas ke console (dev only).
   */
  debug?: boolean;
}

/**
 * Threshold dasar – V1 simple, nanti bisa di-tune ulang di Phase 12.2
 */
const MIN_OVERVIEW_CHARS = 600;
const MIN_PROBLEMS_COUNT = 3;
const MIN_PROBLEMS_COMBINED_CHARS = 200;
const MIN_SKILLS_COUNT = 5;
const MIN_SUBQUERIES_COUNT = 2;
const MIN_FAQ_QA_COUNT = 3;
// Buffer 30–45 hari; di-set 45 supaya lebih konservatif di awal.
const OUTDATED_DAYS_THRESHOLD = 45;

/**
 * Utility kecil supaya aman kalau array null / undefined.
 */
function normalizeArray<T>(value: T[] | null | undefined): T[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [];
}

function safeTrim(value: string | null | undefined): string {
  return (value ?? "").trim();
}

function daysSince(date: Date): number {
  const diffMs = Date.now() - date.getTime();
  const diffDays = diffMs / (1000 * 60 * 60 * 24);
  return diffDays;
}

/**
 * DETECTION ENGINE V1
 *
 * Input:
 *  - slug: string
 *  - keywordData: KeywordData (source-of-truth dari Phase 10)
 *
 * Output:
 *  - List anomaly terstruktur untuk dipakai Classification Engine.
 */
export function detectAnomalies(
  slug: string,
  keywordData: KeywordData,
  options: DetectionOptions = {}
): Anomaly[] {
  const anomalies: Anomaly[] = [];

  const overview = safeTrim(keywordData.overview);
  const problems = normalizeArray(keywordData.problems).map(safeTrim);
  const coreSkills = normalizeArray(keywordData.core_skills).map(safeTrim);
  const aiSubqueries = normalizeArray(keywordData.ai_subqueries).map(safeTrim);
  const faqQuestions = normalizeArray(keywordData.faq_questions).map(safeTrim);
  const faqAnswers = normalizeArray(keywordData.faq_answers).map(safeTrim);
  const brandContext = safeTrim(keywordData.brand_context ?? "");
  const lastUpdatedISO = safeTrim(keywordData.lastUpdatedISO ?? "");

  // 1) OVERVIEW THIN
  if (overview.length < MIN_OVERVIEW_CHARS) {
    anomalies.push({
      type: "thin_overview",
      severity: overview.length < MIN_OVERVIEW_CHARS / 2 ? 3 : 2,
      message: `Overview terlalu pendek (${overview.length} chars, min ${MIN_OVERVIEW_CHARS}).`,
      meta: { length: overview.length, min: MIN_OVERVIEW_CHARS, slug },
    });
  }

  // 2) PROBLEMS THIN
  const problemsCount = problems.filter(Boolean).length;
  const problemsCombinedChars = problems.join(" ").length;
  if (
    problemsCount < MIN_PROBLEMS_COUNT ||
    problemsCombinedChars < MIN_PROBLEMS_COMBINED_CHARS
  ) {
    anomalies.push({
      type: "thin_problems",
      severity:
        problemsCount === 0 || problemsCombinedChars < MIN_PROBLEMS_COMBINED_CHARS / 2
          ? 3
          : 2,
      message: `Problems block terlalu tipis (count=${problemsCount}, chars=${problemsCombinedChars}).`,
      meta: {
        count: problemsCount,
        chars: problemsCombinedChars,
        minCount: MIN_PROBLEMS_COUNT,
        minChars: MIN_PROBLEMS_COMBINED_CHARS,
        slug,
      },
    });
  }

  // 3) SKILLS THIN
  const skillsCount = coreSkills.filter(Boolean).length;
  if (skillsCount < MIN_SKILLS_COUNT) {
    anomalies.push({
      type: "thin_skills",
      severity: skillsCount <= 2 ? 2 : 1,
      message: `Core skills terlalu sedikit (count=${skillsCount}, min=${MIN_SKILLS_COUNT}).`,
      meta: { count: skillsCount, minCount: MIN_SKILLS_COUNT, slug },
    });
  }

  // 4) MISSING / WEAK SUBQUERIES
  const subqueriesCount = aiSubqueries.filter(Boolean).length;
  if (subqueriesCount < MIN_SUBQUERIES_COUNT) {
    anomalies.push({
      type: "missing_subqueries",
      severity: subqueriesCount === 0 ? 3 : 2,
      message: `AI subqueries kurang (count=${subqueriesCount}, min=${MIN_SUBQUERIES_COUNT}).`,
      meta: { count: subqueriesCount, minCount: MIN_SUBQUERIES_COUNT, slug },
    });
  }

  // 5) FAQ WEAK (questions & answers tidak seimbang / terlalu sedikit)
  const faqMinCount = Math.min(
    faqQuestions.filter(Boolean).length,
    faqAnswers.filter(Boolean).length
  );
  if (faqMinCount < MIN_FAQ_QA_COUNT) {
    anomalies.push({
      type: "faq_weak",
      severity: faqMinCount === 0 ? 3 : 2,
      message: `FAQ terlalu lemah (Q&A pair count=${faqMinCount}, min=${MIN_FAQ_QA_COUNT}).`,
      meta: {
        minPairCount: faqMinCount,
        minRequired: MIN_FAQ_QA_COUNT,
        slug,
      },
    });
  }

  // 6) MISSING BRAND CONTEXT
  if (!brandContext || brandContext.length < 200) {
    anomalies.push({
      type: "missing_brand_context",
      severity: !brandContext ? 2 : 1,
      message: `Brand context kosong atau terlalu pendek (length=${brandContext.length}).`,
      meta: { length: brandContext.length, slug },
    });
  }

  // 7) FRESHNESS / LAST UPDATED
  if (!lastUpdatedISO) {
    anomalies.push({
      type: "freshness_outdated",
      severity: 2,
      message: "lastUpdatedISO tidak ada atau kosong.",
      meta: { slug },
    });
  } else {
    const parsed = new Date(lastUpdatedISO);
    if (Number.isNaN(parsed.getTime())) {
      anomalies.push({
        type: "freshness_outdated",
        severity: 2,
        message: `lastUpdatedISO invalid: "${lastUpdatedISO}".`,
        meta: { lastUpdatedISO, slug },
      });
    } else {
      const ageDays = daysSince(parsed);
      if (ageDays > OUTDATED_DAYS_THRESHOLD) {
        anomalies.push({
          type: "freshness_outdated",
          severity: ageDays > OUTDATED_DAYS_THRESHOLD * 2 ? 3 : 2,
          message: `lastUpdatedISO terlalu lama (${ageDays.toFixed(
            1
          )} hari, threshold=${OUTDATED_DAYS_THRESHOLD}).`,
          meta: { ageDays, threshold: OUTDATED_DAYS_THRESHOLD, slug },
        });
      }
    }
  }

  if (options.debug) {
    // Log hanya di dev – tidak dipakai di production
    // supaya Agent mudah di-debug tanpa spam.
    // Prefix dibuat jelas untuk Phase 12.
    // eslint-disable-next-line no-console
    console.log(
      `[Agent][Detection] slug=${slug} anomalies=${anomalies.length}`,
      anomalies.map((a) => a.type)
    );
  }

  return anomalies;
}

/**
 * Helper kecil kalau lo mau quick-detect dari object yang mungkin partial.
 * Bisa dipakai di sandbox / QA tools.
 */
export function detectAnomaliesFromUnknown(
  slug: string,
  raw: Partial<KeywordData>,
  options: DetectionOptions = {}
): Anomaly[] {
  const keyword: KeywordData = {
    slug,
    overview: safeTrim(raw.overview ?? ""),
    problems: normalizeArray(raw.problems),
    getting_started: normalizeArray(raw.getting_started),
    core_skills: normalizeArray(raw.core_skills),
    typical_titles: normalizeArray(raw.typical_titles),
    ai_subqueries: normalizeArray(raw.ai_subqueries),
    faq_questions: normalizeArray(raw.faq_questions),
    faq_answers: normalizeArray(raw.faq_answers),
    brand_context: raw.brand_context ?? "",
    lastUpdatedISO: raw.lastUpdatedISO ?? null,
  };

  return detectAnomalies(slug, keyword, options);
}

