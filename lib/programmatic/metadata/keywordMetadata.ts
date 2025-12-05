// lib/programmatic/metadata/keywordMetadata.ts

/**
 * Keyword Metadata Generator V2
 * ----------------------------------------------
 * Dipakai oleh:
 *  - /remote-jobs/[slug]
 *  - AI Overview hinting
 *  - SERP freshness
 *
 * Rules:
 *  - title harus mengandung keyword utama
 *  - description harus singkat, mengandung intent, + freshness
 *  - canonical wajib stabil
 *  - OG harus minimal: title + desc
 */

import type { Keyword } from "@/lib/programmatic/data/keywords";

export function generateKeywordMetadata(keyword: Keyword | null) {
  if (!keyword) {
    return {
      title: "Remote Jobs | WorkAnywhere.pro",
      description: "Find verified remote jobs and work-from-anywhere opportunities."
    };
  }

  // Freshness text (Phase 10 requirement)
  const currentYear = new Date().getFullYear();
  const monthNames = [
    "January","February","March","April","May","June",
    "July","August","September","October","November","December"
  ];
  const currentMonth = monthNames[new Date().getMonth()];

  const freshnessText = `Updated ${currentMonth} ${currentYear}`;

  return {
    // ------------------------------------------------------------
    // BASIC METADATA
    // ------------------------------------------------------------
    title: `${keyword.title} | Remote Jobs ${currentYear}`,
    description: `${freshnessText} — ${keyword.description}`,

    // ------------------------------------------------------------
    // CANONICAL URL
    // ------------------------------------------------------------
    alternates: {
      canonical: `https://www.workanywhere.pro/remote-jobs/${keyword.slug}`
    },

    // ------------------------------------------------------------
    // OG TAGS
    // ------------------------------------------------------------
    openGraph: {
      title: `${keyword.title} | WorkAnywhere.pro`,
      description: keyword.description,
      url: `https://www.workanywhere.pro/remote-jobs/${keyword.slug}`,
      siteName: "WorkAnywhere.pro",
      type: "article"
    },

    // ------------------------------------------------------------
    // EXTRA HINTS FOR AI SEARCH SYSTEMS
    // ------------------------------------------------------------
    other: {
      "data-ai-summary": keyword.description,
      "data-ai-intent": keyword.intent,
      "data-ai-updated": freshnessText
    }
  };
}
