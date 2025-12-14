// lib/programmatic/slots/load-seo-blocks.ts

import { loadRoleSlotsFromDB } from "./persistence";
import { normalizeSlots } from "../loader/normalize-slots";
import { CANONICAL_ROLE_SLUG_SET } from "../data/roles.config";
import { generateFallbackSeoBlocks } from "./fallback-seo-blocks";
import { isCanonicalRole } from "../data/canonical-roles";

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
 * 
 * ⚠️ GUARDRAIL: CANONICAL ROLE PAGES
 * For canonical role pages, SEO content MUST come from role_enriched (GPT output).
 * Slot/template engine is DISABLED for canonical roles.
 * If GPT data is missing, return empty blocks (never fallback to template).
 */
export async function loadSeoBlocks(slug: string): Promise<SeoBlocks> {
  const isCanonical = isCanonicalRole(slug);
  
  if (process.env.NODE_ENV === "development") {
    console.log("[SEO_BLOCKS]", slug, isCanonical ? "(CANONICAL - GPT ONLY)" : "");
  }

  const raw = await loadRoleSlotsFromDB(slug);

  if (!raw) {
    // ⚠️ CANONICAL ROLE GUARD: Never use fallback template for canonical roles
    // Canonical roles MUST have GPT-enriched content in role_enriched table.
    // If missing, return empty blocks (will be handled by normalizeRolePageData).
    if (isCanonical) {
      if (process.env.NODE_ENV === "development") {
        console.warn("[SEO_BLOCKS][CANONICAL_MISSING]", slug, "GPT enrichment missing - returning empty blocks");
      }
      return {
        faq: [],
        careerPathways: [],
        skillInsights: null,
        marketSignals: null,
        longForm: null,
      };
    }
    
    // ✅ Non-canonical roles can use fallback (legacy behavior)
    if (CANONICAL_ROLE_SLUG_SET.has(slug)) {
      console.log("[SEO_BLOCKS][FALLBACK]", slug, "Using canonical fallback (not yet enriched)");
      return generateFallbackSeoBlocks(slug);
    }

    console.warn("[SEO_BLOCKS][MISSING]", slug, "(non-canonical role without enrichment)");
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

  // Dev-only sanity log for canonical roles
  if (process.env.NODE_ENV === "development" && isCanonical) {
    const faqCount = faq.length;
    const hasMarketSignals = !!normalized.marketSignals;
    const hasSkillInsights = !!normalized.skillInsights;
    const hasLongForm = !!normalized.longForm;
    const relatedRolesCount = normalized.relatedRoles.length;
    
    console.log("[SEO_BLOCKS][CANONICAL_LOADED]", slug, {
      source: "GPT",
      faqCount,
      hasSkillInsights,
      hasMarketSignals,
      hasLongForm,
      relatedRolesCount,
    });
  }

  return {
    faq,
    careerPathways,
    skillInsights: normalized.skillInsights,
    marketSignals: normalized.marketSignals,
    longForm: normalized.longForm,
  };
}
