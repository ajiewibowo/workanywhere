// lib/programmatic/slots/extract-slots.ts

import { normalizeText, normalizeArray, normalizeFAQ } from "./slot-normalizer";

import type { RoleSlotPayload, SkillInsightsJSON, MarketFactsJSON } from "./types";

/**
 * Utility kecil untuk ambil konten di bawah heading tertentu.
 */
function extractSection(markdown: string, heading: string): string {
  const regex = new RegExp(`## ${heading}[\\s\\S]*?(?=\\n## |$)`, "i");
  const match = markdown.match(regex);
  if (!match) return "";

  return match[0]
    .replace(new RegExp(`## ${heading}`, "i"), "")
    .trim();
}

/**
 * Extract bullet items dari sebuah section markdown.
 */
function extractBullets(section: string): string[] {
  return section
    .split("\n")
    .map(line => line.trim())
    .filter(line => line.startsWith("-") || line.startsWith("*"))
    .map(line => line.replace(/^[-*]\s*/, "").trim());
}

/**
 * Extract FAQ dari markdown (format Q: / A:)
 */
function extractFAQ(section: string) {
  const lines = section.split("\n").map(l => l.trim());
  const faq: { q: string; a: string }[] = [];

  let currentQ = "";
  let currentA = "";

  for (const line of lines) {
    if (/^Q[:\-]/i.test(line)) {
      if (currentQ && currentA) {
        faq.push({ q: currentQ, a: currentA });
      }
      currentQ = line.replace(/^Q[:\-]\s*/i, "");
      currentA = "";
    } else if (/^A[:\-]/i.test(line)) {
      currentA = line.replace(/^A[:\-]\s*/i, "");
    }
  }

  if (currentQ && currentA) faq.push({ q: currentQ, a: currentA });

  return normalizeFAQ(faq);
}

/**
 * MAIN FUNCTION — Convert governanceOutput markdown → slot JSON
 */
export function extractSlotsFromMarkdown(
  markdown: string,
  enrichment: {
    facts: MarketFactsJSON | null;
    skills: SkillInsightsJSON | null;
    signals: string;
  },
  relatedRoles: string[],
): RoleSlotPayload {
  
  const overview = normalizeText(extractSection(markdown, "Overview"));
  const responsibilities = extractBullets(extractSection(markdown, "Responsibilities"));
  const keySkills = extractBullets(extractSection(markdown, "Skills"));
  const marketInsights = normalizeText(extractSection(markdown, "Market Insights"));
  const faq = extractFAQ(extractSection(markdown, "FAQ"));

  // Default values untuk enrichment jika null
  const defaultFacts: MarketFactsJSON = {
    demandYoY: null,
    techStacks: [],
    hiringCompanies: [],
    salaryRange: { low: null, high: null },
  };

  const defaultSkills: SkillInsightsJSON = {
    summary: "",
    topSkills: [],
  };

  const facts = enrichment.facts || defaultFacts;
  const skills = enrichment.skills || defaultSkills;

  return {
    overview,
    keySkills,
    responsibilities,
    marketInsights,
    faq,

    salary: {
      low: facts.salaryRange.low,
      median: facts.salaryRange.low, // placeholder
      high: facts.salaryRange.high,
      currency: "USD",
    },

    marketFacts: facts,
    skillInsights: skills,
    marketSignals: enrichment.signals,
    relatedRoles: relatedRoles ?? [],
  };
}
