// lib/programmatic/slots/load-seo-blocks.ts

import { loadRoleSlotsFromDB } from "./persistence";
import { normalizeSlots } from "../loader/normalize-slots";

export type SeoBlocks = {
  faq: Array<{ question: string; answer: string }>;
  careerPathways: string[]; // (sementara kosong / not wired)
  skillInsights: string | null;
  marketSignals: string | null;
  longForm: string | null;
};

/**
 * Load SEO blocks from pre-computed slots in DB.
 * Sumber utama: kolom `slots` di table role_enriched.
 * NO LLM calls – pure DB read.
 * Uses normalizeSlots() for consistent shape and type safety.
 */
export async function loadSeoBlocks(slug: string): Promise<SeoBlocks> {
  console.log("[SEO_BLOCKS]", slug);

  const raw = await loadRoleSlotsFromDB(slug);

  if (!raw) {
    console.warn("[SEO_BLOCKS][MISSING]", slug);
    return {
      faq: [],
      careerPathways: [],
      skillInsights: null,
      marketSignals: null,
      longForm: null,
    };
  }

  // Use normalizeSlots() for consistent data shape
  const normalized = normalizeSlots(raw);

  // Convert normalized FAQ format to SeoBlocks format
  const faq = normalized.faq.map((item) => ({
    question: item.q,
    answer: item.a,
  }));

  // Pathways – sementara kita matikan dulu di UI
  const careerPathways: string[] = [];

  // Logging buat debug
  const faqCount = faq.length;
  const hasMarketSignals = !!normalized.marketSignals;
  const hasSkillInsights = !!normalized.skillInsights;
  const hasLongForm = !!normalized.longForm;
  const relatedRolesCount = normalized.relatedRoles.length;

  console.log("[SEO_BLOCKS][LOADED]", slug, {
    faqCount,
    hasSkillInsights,
    hasMarketSignals,
    hasLongForm,
    relatedRolesCount,
  });

  return {
    faq,
    careerPathways,
    skillInsights: normalized.skillInsights,
    marketSignals: normalized.marketSignals,
    longForm: normalized.longForm,
  };
}
