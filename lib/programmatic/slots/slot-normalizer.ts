import { RoleSlotPayload, FAQItem } from "./types";

/**
 * Sanitizes AI output into clean, premium-format UI content.
 * Limits paragraph length, trims bullet lists, removes duplicates,
 * flattens markdown noise, enforces consistent structure.
 */

export function normalizeSlots(raw: RoleSlotPayload): RoleSlotPayload {
  const normalized: RoleSlotPayload = {
    overview: cleanOverview(raw.overview),
    keySkills: cleanBullets(raw.keySkills, 6),
    responsibilities: cleanBullets(raw.responsibilities, 5),
    marketInsights: cleanParagraph(raw.marketInsights, 300),
    marketSignals: cleanSignalsToString(raw.marketSignals),
    relatedRoles: dedupe(raw.relatedRoles).slice(0, 6),
    faq: raw.faq || [],
    salary: raw.salary || { low: null, median: null, high: null, currency: null },
    marketFacts: raw.marketFacts || {
      demandYoY: null,
      techStacks: [],
      hiringCompanies: [],
      salaryRange: { low: null, high: null },
    },
    skillInsights: raw.skillInsights || {
      summary: "",
      topSkills: [],
    },
  };
  
  // Preserve injected metrics fields (quickFacts, marketStats, jobTrends)
  const rawAny = raw as any;
  if (rawAny.quickFacts) {
    (normalized as any).quickFacts = rawAny.quickFacts;
  }
  if (rawAny.marketStats) {
    (normalized as any).marketStats = rawAny.marketStats;
  }
  if (rawAny.jobTrends) {
    (normalized as any).jobTrends = rawAny.jobTrends;
  }
  
  return normalized;
}

// -------------------------------------------
// Helpers
// -------------------------------------------

function cleanOverview(text?: string | any): string {
  if (!text) return "";
  // Ensure it's a string
  const str = typeof text === "string" ? text : String(text);
  const trimmed = str.replace(/[\r\n]+/g, " ").trim();
  return trimmed.length > 240 ? trimmed.slice(0, 240) + "…" : trimmed;
}

function cleanParagraph(text?: string | any, max = 220): string {
  if (!text) return "";
  // Ensure it's a string
  const str = typeof text === "string" ? text : String(text);
  const trimmed = str.replace(/[*#>-]+/g, "").replace(/\n+/g, " ").trim();
  return trimmed.length > max ? trimmed.slice(0, max) + "…" : trimmed;
}

function cleanBullets(arr?: string[], limit = 6): string[] {
  if (!arr) return [];
  let cleaned = arr
    .map((item) => item.replace(/[*\-•]+/g, "").trim())
    .filter(Boolean);

  cleaned = dedupe(cleaned);
  return cleaned.slice(0, limit);
}

function cleanSignalsToString(signals?: any): string {
  if (!signals) return "";
  
  // If it's already a string, clean and return it
  if (typeof signals === "string") {
    return cleanParagraph(signals, 300);
  }
  
  // If it's an object, convert to string format
  if (typeof signals === "object") {
    const parts: string[] = [];
    if (signals.marketTrend) parts.push(`Market trend: ${signals.marketTrend}`);
    if (signals.hiringVelocity) parts.push(`Hiring velocity: ${signals.hiringVelocity}`);
    if (signals.activeRemoteRoles) parts.push(`Active remote roles: ${signals.activeRemoteRoles}`);
    return parts.join(". ") || "";
  }
  
  return "";
}

function dedupe(arr: string[] = []) {
  return [...new Set(arr)];
}

// -------------------------------------------
// Helpers used by extract-slots.ts
// -------------------------------------------

export function normalizeText(input: string | null | undefined): string {
  if (!input) return "";
  return input
    .replace(/\r\n/g, "\n")
    .replace(/\n+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeArray(items: (string | null | undefined)[] | null | undefined): string[] {
  if (!items) return [];
  const cleaned = items
    .map((item) => (item ?? "").toString().trim())
    .filter(Boolean);
  return Array.from(new Set(cleaned));
}

export function normalizeFAQ(items: FAQItem[] | null | undefined): FAQItem[] {
  if (!items) return [];
  return items
    .map((item) => ({
      q: normalizeText(item.q),
      a: normalizeText(item.a),
    }))
    .filter((item) => item.q && item.a);
}
