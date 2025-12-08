// lib/programmatic/slots/slot-mapper.ts

import type { RoleSlotPayload } from "./types";
import { atomizeSkillList, atomizeResponsibilities } from "./atomizers";

/**
 * Premium Slot Mapper
 * Transforms raw slot JSON into clean, concise, enterprise-grade UI content.
 * No LLM usage - pure data transformation functions.
 */

export interface PremiumSlots {
  overview: string;
  keySkills: string[];
  responsibilities: string[];
  salary: {
    low: number | null;
    median: number | null;
    high: number | null;
  };
  quickFacts: {
    activeRoles: number;
    dominantTech: string[];
    remoteStatus: string;
    seniority: string;
    salaryLabel: string | null;
  };
  marketInsights: {
    activeRoles: number;
    trendLabel: string;
    dominantTech: string[];
  };
  marketSignals: string;
  jobTrends: {
    jobsLast30d: number;
    trendLabel: string;
  };
  relatedRoles: string[];
}

/**
 * Shortens overview text to max 2-3 sentences
 */
function shortenOverview(text: string): string {
  if (!text) return "";
  
  const cleaned = text.replace(/[\r\n]+/g, " ").trim();
  const sentences = cleaned.split(/[.!?]+/).filter(s => s.trim().length > 0);
  
  // Take first 2-3 sentences
  const selected = sentences.slice(0, 3);
  const result = selected.join(". ").trim();
  
  // Ensure it ends with punctuation
  if (result && !/[.!?]$/.test(result)) {
    return result + ".";
  }
  
  return result || cleaned.slice(0, 200);
}

/**
 * Extracts and cleans skill pills - max 6 items, removes long sentences
 */
function extractSkillPills(arr: string[]): string[] {
  if (!arr || !Array.isArray(arr)) return [];
  
  return arr
    .map(item => {
      // Remove markdown bullets
      let cleaned = item.replace(/[*\-•]+/g, "").trim();
      // Remove long sentences (split by period and take first part if too long)
      if (cleaned.length > 50) {
        const parts = cleaned.split(/[.!?]/);
        cleaned = parts[0]?.trim() || cleaned.slice(0, 50);
      }
      return cleaned;
    })
    .filter(Boolean)
    .filter((item, index, self) => self.indexOf(item) === index) // dedupe
    .slice(0, 6);
}

/**
 * Extracts responsibilities - max 5 items
 */
function extractResponsibilities(arr: string[]): string[] {
  if (!arr || !Array.isArray(arr)) return [];
  
  return arr
    .map(item => item.replace(/[*\-•]+/g, "").trim())
    .filter(Boolean)
    .filter((item, index, self) => self.indexOf(item) === index) // dedupe
    .slice(0, 5);
}

/**
 * Cleans market insights object - ensures all values are string/number, no nested objects
 */
function cleanMarketInsights(
  raw: RoleSlotPayload
): { trend: string | number | null; velocity: string | number | null; roles: string | number | null } {
  const marketFacts = raw.marketFacts;
  
  // Extract trend from demandYoY
  const trend = marketFacts?.demandYoY !== null && marketFacts?.demandYoY !== undefined
    ? marketFacts.demandYoY
    : null;
  
  // Extract velocity (could be derived from marketInsights text or use null)
  // For now, we'll try to extract from marketInsights string or use null
  let velocity: string | number | null = null;
  if (raw.marketInsights && typeof raw.marketInsights === "string") {
    const lower = raw.marketInsights.toLowerCase();
    // Try to find velocity indicators
    const velocityMatch = lower.match(/(?:velocity|growth|increase|decrease|change).*?(\d+)/);
    if (velocityMatch) {
      velocity = parseInt(velocityMatch[1], 10);
    }
  }
  
  // Extract roles count
  const roles = (marketFacts as any)?.activeRemoteRoles !== undefined
    ? (marketFacts as any).activeRemoteRoles
    : (marketFacts as any)?.activeRoles !== undefined
    ? (marketFacts as any).activeRoles
    : null;
  
  return {
    trend: typeof trend === "number" ? trend : null,
    velocity: velocity,
    roles: typeof roles === "number" ? roles : typeof roles === "string" ? roles : null,
  };
}

/**
 * Shortens market signals to max 60-90 words
 */
function shortenMarketSignals(str: string): string {
  if (!str) return "";
  
  const cleaned = str.replace(/[\r\n]+/g, " ").trim();
  const words = cleaned.split(/\s+/);
  
  // Take max 90 words
  const selected = words.slice(0, 90);
  const result = selected.join(" ").trim();
  
  // Ensure it ends properly
  if (result && !/[.!?]$/.test(result) && words.length > 90) {
    return result + "...";
  }
  
  return result;
}

/**
 * Maps salary object with N/A fallback
 */
function mapSalary(salaryObj: RoleSlotPayload["salary"]): {
  low: number | null;
  median: number | null;
  high: number | null;
} {
  if (!salaryObj) {
    return { low: null, median: null, high: null };
  }
  
  return {
    low: typeof salaryObj.low === "number" ? salaryObj.low : null,
    median: typeof salaryObj.median === "number" ? salaryObj.median : null,
    high: typeof salaryObj.high === "number" ? salaryObj.high : null,
  };
}

/**
 * Format salary label for display (e.g., "USD $80k–$170k")
 * Returns null if salary data is invalid or not available
 */
function formatSalaryLabel(salary: {
  low: number | null;
  median: number | null;
  high: number | null;
}): string | null {
  if (!salary.low || !salary.high) {
    return null;
  }
  // contoh format: USD $100k–$180k
  const toK = (v: number) => Math.round(v / 1000);
  return `USD $${toK(salary.low)}k–$${toK(salary.high)}k`;
}

/**
 * Extracts job trends data from raw slots
 */
function extractJobTrends(raw: RoleSlotPayload): {
  jobsLast30d: number;
  trendLabel: string;
} {
  const rawAny = raw as any;
  
  // Try to get from injected jobTrends
  if (rawAny.jobTrends?.jobsLast30d !== undefined && rawAny.jobTrends?.trendLabel) {
    return {
      jobsLast30d: typeof rawAny.jobTrends.jobsLast30d === "number" ? rawAny.jobTrends.jobsLast30d : 0,
      trendLabel: typeof rawAny.jobTrends.trendLabel === "string" ? rawAny.jobTrends.trendLabel : "Stable",
    };
  }
  
  // Fallback: try to extract from marketInsights text
  let trendLabel: string = "Stable";
  if (raw.marketInsights && typeof raw.marketInsights === "string") {
    const lower = raw.marketInsights.toLowerCase();
    if (lower.includes("trending up") || lower.includes("increasing")) {
      trendLabel = "Trending up";
    } else if (lower.includes("declining") || lower.includes("decreasing")) {
      trendLabel = "Declining";
    }
  }
  
  return {
    jobsLast30d: 0,
    trendLabel,
  };
}

/**
 * MAIN FUNCTION - Maps raw slots to premium format
 */
export function mapRoleSlots(raw: RoleSlotPayload): PremiumSlots {
  const rawAny = raw as any;
  const salary = mapSalary(raw.salary);
  
  // Extract quickFacts from injected data
  const quickFacts = rawAny.quickFacts || {};
  
  // Extract marketStats from injected data
  const marketStats = rawAny.marketStats || {};
  
  // Extract jobTrends
  const jobTrends = extractJobTrends(raw);
  
  return {
    overview: shortenOverview(raw.overview || ""),
    keySkills: atomizeSkillList(raw.keySkills || []),
    responsibilities: atomizeResponsibilities(raw.responsibilities || []),
    salary,
    quickFacts: {
      activeRoles: quickFacts.activeRoles ?? 0,
      dominantTech: Array.isArray(quickFacts.dominantTech) ? quickFacts.dominantTech : [],
      remoteStatus: quickFacts.remoteStatus ?? "Unknown",
      seniority: quickFacts.seniority ?? "Mid",
      salaryLabel: formatSalaryLabel(salary),
    },
    marketInsights: {
      activeRoles: marketStats.activeRoles ?? 0,
      trendLabel: marketStats.trendLabel ?? "Stable",
      dominantTech: Array.isArray(marketStats.dominantTech) ? marketStats.dominantTech : [],
    },
    marketSignals: shortenMarketSignals(raw.marketSignals || ""),
    jobTrends,
    relatedRoles: raw.relatedRoles || [],
  };
}
