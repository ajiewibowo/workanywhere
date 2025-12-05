// lib/programmatic/ai-enrichment/context.ts

import { getKeywordData } from "../data/keywords";

export type EnrichmentContext = {
  keywordSlug: string;
  keyword: string;
  overview: string;
  problems: string[];
  gettingStarted: string[];
  skills: string[];
  titles: string[];
  subqueries: string[];
  faq: { q: string; a: string }[];
  brandContext: string;
  lastUpdatedISO: string;
  // Optional future fields (Phase 11+):
  centroidVector?: number[];
  personaTags?: string[];
};

/**
 * Fallback context kalau slug tidak ditemukan di dictionary.
 * Harus selalu return bentuk yang valid untuk mencegah runtime error.
 */
function buildEmptyContext(slug: string): EnrichmentContext {
  return {
    keywordSlug: slug,
    keyword: slug.replace(/-/g, " "),
    overview: "",
    problems: [],
    gettingStarted: [],
    skills: [],
    titles: [],
    subqueries: [],
    faq: [],
    brandContext: "",
    lastUpdatedISO: new Date().toISOString(),
    centroidVector: undefined,
    personaTags: [],
  };
}

/**
 * Membangun EnrichmentContext dari canonical keyword dictionary (keywords.ts).
 *
 * Sumber data:
 * - getKeywordData(slug) → Keyword | null
 * Mapping utama:
 * - overview            ← keyword.overview (fallback: description)
 * - problems            ← keyword.problems
 * - gettingStarted      ← keyword.getting_started
 * - skills              ← keyword.core_skills
 * - titles              ← keyword.typical_titles
 * - subqueries          ← keyword.ai_subqueries
 * - faq                 ← zip(faq_questions || faq, faq_answers)
 * - brandContext        ← keyword.brand_context
 * - lastUpdatedISO      ← keyword.lastUpdatedISO
 */
export function buildEnrichmentContextFromKeywordSlug(
  params: { slug: string }
): EnrichmentContext {
  const { slug } = params;
  const keyword = getKeywordData(slug);

  if (!keyword) {
    return buildEmptyContext(slug);
  }

  // FAQ mapping:
  // - Prioritas pakai faq_questions + faq_answers jika tersedia.
  // - Kalau tidak ada faq_questions, pakai faq sebagai pertanyaan.
  const faqQuestions = keyword.faq_questions && keyword.faq_questions.length > 0
    ? keyword.faq_questions
    : keyword.faq ?? [];

  const faqAnswers = keyword.faq_answers ?? [];

  const faq = faqQuestions.map((q, index) => ({
    q,
    a: faqAnswers[index] ?? "",
  }));

  return {
    keywordSlug: slug,
    keyword: keyword.title || slug.replace(/-/g, " "),
    overview: keyword.overview ?? keyword.description ?? "",
    problems: keyword.problems ?? [],
    gettingStarted: keyword.getting_started ?? [],
    skills: keyword.core_skills ?? [],
    titles: keyword.typical_titles ?? [],
    subqueries: keyword.ai_subqueries ?? [],
    faq,
    brandContext: keyword.brand_context ?? "",
    lastUpdatedISO: keyword.lastUpdatedISO ?? new Date().toISOString(),
    centroidVector: undefined,
    personaTags: [],
  };
}
