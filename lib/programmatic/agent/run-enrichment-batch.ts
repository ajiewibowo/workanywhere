// lib/programmatic/agent/run-enrichment-batch.ts
// Phase 12 – Batch runner kecil (max ~10 slug untuk QA)
// Memakai runEnrichmentForSlug + getKeywordData.

import type { KeywordData } from "./detection-engine";
import type { EnrichmentHookResult } from "./action-hooks/enrichment-hook";
import { runEnrichmentForSlug } from "./run-enrichment-for-slug";

// ⛳️ SESUAIKAN dengan module data lo.
import { getKeywordData, KEYWORDS } from "../data/keywords";
import type { Keyword } from "../data/keywords";

/**
 * Adapt Keyword ke KeywordData untuk detection engine.
 */
function adaptKeywordToKeywordData(keyword: Keyword): KeywordData {
  return {
    slug: keyword.slug,
    overview: keyword.overview ?? keyword.description ?? "",
    problems: keyword.problems ?? [],
    getting_started: keyword.getting_started ?? [],
    core_skills: keyword.core_skills ?? [],
    typical_titles: keyword.typical_titles ?? [],
    ai_subqueries: keyword.ai_subqueries ?? [],
    faq_questions: keyword.faq_questions ?? keyword.faq ?? [],
    faq_answers: keyword.faq_answers ?? [],
    brand_context: keyword.brand_context ?? null,
    lastUpdatedISO: keyword.lastUpdatedISO ?? null,
  };
}

export interface BatchItemResult {
  slug: string;
  status: "ok" | "missing_keyword" | "error";
  hookResult?: EnrichmentHookResult;
  errorMessage?: string;
}

export interface BatchRunOptions {
  debug?: boolean;
  persist?: boolean;
  limit?: number; // default 10
}

/**
 * Ambil daftar slug default untuk batch kecil.
 * V1: simply ambil N slug pertama dari KEYWORDS.
 */
export function getDefaultBatchSlugs(limit: number = 10): string[] {
  return KEYWORDS.slice(0, limit).map((k) => k.slug);
}

/**
 * Jalankan batch enrichment untuk beberapa slug.
 *
 * NOTE: V1 pakai sequential loop (biar gampang lihat log & aman rate-limit).
 * Nanti kalau mau, bisa diganti Promise.all dengan concurrency limit.
 */
export async function runEnrichmentBatch(
  slugs: string[],
  options: BatchRunOptions = {}
): Promise<BatchItemResult[]> {
  const { debug = false, persist = true, limit = 10 } = options;

  const sliced = slugs.slice(0, limit);
  const results: BatchItemResult[] = [];

  for (const slug of sliced) {
    const keyword = getKeywordData(slug);

    if (!keyword) {
      if (debug) {
        // eslint-disable-next-line no-console
        console.warn("[Agent][Batch] missing keyword for slug", slug);
      }
      results.push({
        slug,
        status: "missing_keyword",
        errorMessage: "Keyword not found for this slug.",
      });
      continue;
    }

    try {
      const keywordData = adaptKeywordToKeywordData(keyword);
      const hookResult = await runEnrichmentForSlug(slug, keywordData, {
        debug,
        persist,
      });

      results.push({
        slug,
        status: "ok",
        hookResult,
      });
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Unknown error in batch runner";

      if (debug) {
        // eslint-disable-next-line no-console
        console.error("[Agent][Batch] error for slug", slug, msg);
      }

      results.push({
        slug,
        status: "error",
        errorMessage: msg,
      });
    }
  }

  if (debug) {
    // eslint-disable-next-line no-console
    console.log("[Agent][Batch] completed", {
      total: sliced.length,
      ok: results.filter((r) => r.status === "ok").length,
    });
  }

  return results;
}

