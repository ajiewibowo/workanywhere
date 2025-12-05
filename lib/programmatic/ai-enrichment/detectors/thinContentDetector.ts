// lib/programmatic/ai-enrichment/detectors/thinContentDetector.ts

import { EnrichmentContext } from "../context";

export type ThinContentFlags = {
  overviewThin: boolean;
  problemsThin: boolean;
  faqThin: boolean;
  subqueriesThin: boolean;
  genericContent: boolean;
  weakSections: string[];
};

/**
 * ThinContentDetector V1 (rule-based, cheap, deterministic)
 *
 * Tujuan:
 * - Memberikan sinyal cepat apakah sebuah keyword page "tipis"
 *   di beberapa area penting.
 * - HANYA pakai EnrichmentContext, tanpa call ke LLM / API.
 *
 * NOTE:
 * - Threshold dibuat konservatif (lebih baik over-detect daripada under-detect).
 * - Ini baru V1, nanti bisa di-tune setelah Phase 11 jalan.
 */
export function detectThinContent(context: EnrichmentContext): ThinContentFlags {
  const weakSections: string[] = [];

  // 1) Overview terlalu pendek
  const overviewLength = (context.overview || "").trim().length;
  const overviewThin = overviewLength > 0 && overviewLength < 200;
  if (overviewLength === 0) {
    weakSections.push("overview-missing");
  } else if (overviewThin) {
    weakSections.push("overview-thin");
  }

  // 2) Problems terlalu sedikit
  const problemsCount = context.problems?.length ?? 0;
  const problemsThin = problemsCount > 0 && problemsCount < 2;
  if (problemsCount === 0) {
    weakSections.push("problems-missing");
  } else if (problemsThin) {
    weakSections.push("problems-thin");
  }

  // 3) FAQ terlalu sedikit
  const faqCount = context.faq?.length ?? 0;
  const faqThin = faqCount > 0 && faqCount < 2;
  if (faqCount === 0) {
    weakSections.push("faq-missing");
  } else if (faqThin) {
    weakSections.push("faq-thin");
  }

  // 4) Subqueries terlalu sedikit
  const subqueriesCount = context.subqueries?.length ?? 0;
  const subqueriesThin = subqueriesCount > 0 && subqueriesCount < 2;
  if (subqueriesCount === 0) {
    weakSections.push("subqueries-missing");
  } else if (subqueriesThin) {
    weakSections.push("subqueries-thin");
  }

  // 5) Generic content signal:
  //    Jika semua list (gettingStarted, skills, titles) kosong,
  //    anggap konten masih sangat generik.
  const hasGettingStarted = (context.gettingStarted?.length ?? 0) > 0;
  const hasSkills = (context.skills?.length ?? 0) > 0;
  const hasTitles = (context.titles?.length ?? 0) > 0;

  const genericContent = !hasGettingStarted && !hasSkills && !hasTitles;
  if (genericContent) {
    weakSections.push("generic-content");
  }

  return {
    overviewThin,
    problemsThin,
    faqThin,
    subqueriesThin,
    genericContent,
    weakSections,
  };
}
