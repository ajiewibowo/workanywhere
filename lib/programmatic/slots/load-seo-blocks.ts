// lib/programmatic/slots/load-seo-blocks.ts

import { loadRoleSlotsFromDB } from "./persistence";
import { normalizeSlots } from "./slot-normalizer";
import type { RoleSlotPayload } from "./types";

export type SeoBlocks = {
  faq: Array<{ question: string; answer: string }>;
  careerPathways: string[]; // Can be derived from relatedRoles or other sources
  skillInsights: string | null;
  marketSignals: string | null;
  longForm: string | null;
};

/**
 * Load SEO blocks from slot engine (prewarmed slots from DB)
 * NO LLM calls - pure data extraction from DB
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

  const slots = normalizeSlots(raw);

  // Extract FAQ
  const faq = Array.isArray(slots.faq)
    ? slots.faq
        .map((item: any) => {
          // Handle both {q, a} and {question, answer} formats
          const question = item.q ?? item.question ?? "";
          const answer = item.a ?? item.answer ?? "";
          return {
            question: String(question),
            answer: String(answer),
          };
        })
        .filter((f) => f.question && f.answer)
    : [];

  // Extract skill insights (from skillInsights.summary or keySkills)
  let skillInsights: string | null = null;
  if (slots.skillInsights && typeof slots.skillInsights === "object") {
    const si = slots.skillInsights as any;
    if (si.summary && typeof si.summary === "string") {
      skillInsights = si.summary;
    }
  }

  // Extract market signals
  const marketSignals =
    typeof slots.marketSignals === "string" && slots.marketSignals.length > 0
      ? slots.marketSignals
      : null;

  // Extract long form content (can be from overview or marketInsights if long enough)
  let longForm: string | null = null;
  if (slots.overview && typeof slots.overview === "string" && slots.overview.length > 200) {
    longForm = slots.overview;
  } else if (
    slots.marketInsights &&
    typeof slots.marketInsights === "string" &&
    slots.marketInsights.length > 200
  ) {
    longForm = slots.marketInsights;
  }

  // Extract career pathways from relatedRoles
  const careerPathways = Array.isArray(slots.relatedRoles)
    ? slots.relatedRoles.map((r) => String(r)).filter(Boolean)
    : [];

  console.log("[SEO_BLOCKS][LOADED]", slug, {
    faqCount: faq.length,
    hasSkillInsights: !!skillInsights,
    hasMarketSignals: !!marketSignals,
    hasLongForm: !!longForm,
    pathwaysCount: careerPathways.length,
  });

  return {
    faq,
    careerPathways,
    skillInsights,
    marketSignals,
    longForm,
  };
}
