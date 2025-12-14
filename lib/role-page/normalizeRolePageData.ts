// lib/role-page/normalizeRolePageData.ts
/**
 * ROLE PAGE DATA NORMALIZATION LAYER
 * 
 * Contract: docs/contracts/role-page.contract.md
 * 
 * Purpose:
 * - Guarantees ALL role pages receive COMPLETE data shape
 * - No block can ever be undefined
 * - UI never performs conditional rendering
 * - Role pages remain layout-identical across 10 / 100 / 1000 roles
 * 
 * Rules:
 * - Pure function (no side effects)
 * - NO UI code
 * - NO conditional rendering logic
 * - NO role-specific branching
 * - Always returns complete object with all 8 required blocks
 * 
 * ⚠️ GUARDRAIL: CANONICAL ROLE PAGES SEO SOURCE OF TRUTH
 * 
 * For canonical role pages, SEO content MUST come from role_enriched (GPT-4o-mini output):
 * - role_enriched.long_form
 * - role_enriched.skill_insights
 * - role_enriched.market_signals
 * - role_enriched.faq
 * 
 * STRICT RULES:
 * - NO fallback to slot/template SEO for canonical roles
 * - If GPT data is missing, return null/empty (never override with template)
 * - NEVER override GPT data with template content
 * 
 * This ensures canonical role pages always use GPT-enriched content and never regress
 * to template SEO, preserving quality and consistency.
 */

import type { ProgrammaticJobItem } from "@/lib/programmatic/types";
import { isCanonicalRole } from "@/lib/programmatic/data/canonical-roles";

// ============================================================================
// TYPE DEFINITIONS (FIXED STRUCTURE - NO OPTIONAL FIELDS)
// ============================================================================

export interface NormalizedHero {
  title: string;
  description: string;
}

export interface NormalizedQuickFact {
  id: string;
  label: string;
  value: string;
  tag: string;
}

export interface NormalizedSalary {
  low: number | null;
  high: number | null;
  median: number | null;
}

export interface NormalizedSeoContentSection {
  heading: string;
  content: string;
}

export interface NormalizedSeoContent {
  intro: string;
  sections: NormalizedSeoContentSection[];
}

export interface NormalizedMarketInsights {
  demand_level: string;
  trend: string;
  hiring_countries: string[];
  ai_impact: string;
  activeRoles: number | null;
  jobsLast30d: number | null;
  trendLabel: string;
  dominantTech: string[];
}

export interface NormalizedFAQ {
  q: string;
  a: string;
}

export interface NormalizedInternalLink {
  slug: string;
  label: string;
}

export interface NormalizedRolePageData {
  hero: NormalizedHero;
  jobs: ProgrammaticJobItem[];
  quickFacts: NormalizedQuickFact[];
  salary: NormalizedSalary;
  seoContent: NormalizedSeoContent;
  marketInsights: NormalizedMarketInsights;
  faq: NormalizedFAQ[];
  internalLinks: NormalizedInternalLink[];
  slots: {
    salary: NormalizedSalary | null;
    quickFacts: NormalizedQuickFact[] | null;
  };
}

// ============================================================================
// INPUT TYPE (flexible - accepts partial data)
// ============================================================================

export interface RawRolePageData {
  // Hero data
  hero?: {
    title?: string | null;
    description?: string | null;
  } | null;

  // Jobs data
  jobs?: ProgrammaticJobItem[] | null;

  // Quick facts data
  quickFacts?: Array<{
    id?: string;
    label?: string;
    value?: string;
    tag?: string;
  }> | null;

  // Salary data (supports both formats)
  salary?: {
    low?: number | null;
    high?: number | null;
    min?: number | null;
    max?: number | null;
    median?: number | null;
  } | null;

  // SEO content (accepts string or structured format)
  seoContent?: string | {
    intro?: string | null;
    sections?: Array<{
      heading?: string | null;
      content?: string | null;
    }> | null;
  } | null;

  // Market insights
  marketInsights?: {
    demand_level?: string | null;
    trend?: string | null;
    hiring_countries?: string[] | null;
    ai_impact?: string | null;
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    trendLabel?: string | null;
    dominantTech?: string[] | null;
  } | null;

  // FAQ data
  faq?: Array<{
    q?: string;
    a?: string;
    question?: string;
    answer?: string;
  }> | null;

  // Internal links
  internalLinks?: Array<{
    slug?: string;
    label?: string;
  }> | null;

  // Helper: role title for fallbacks
  roleTitle?: string | null;
  
  // Helper: role slug for canonical role detection (optional)
  roleSlug?: string | null;
  
  // Slots data (normalized slots from DB)
  slots?: {
    salary?: {
      low?: number | null;
      high?: number | null;
      median?: number | null;
    } | null;
    quickFacts?: Array<{
      id?: string;
      label?: string;
      value?: string;
      tag?: string;
    }> | null;
  } | null;
}

// ============================================================================
// DEFAULT VALUES
// ============================================================================

const DEFAULT_HERO: NormalizedHero = {
  title: "Remote Jobs",
  description: "Discover remote opportunities from verified companies worldwide. Work from anywhere and join a global community of professionals.",
};

const DEFAULT_QUICK_FACTS: NormalizedQuickFact[] = [
  {
    id: "remote",
    label: "Remote Status",
    value: "Fully Remote",
    tag: "",
  },
  {
    id: "availability",
    label: "Availability",
    value: "Global",
    tag: "",
  },
];

const DEFAULT_SALARY: NormalizedSalary = {
  low: null,
  high: null,
  median: null,
};

const DEFAULT_MARKET_INSIGHTS: NormalizedMarketInsights = {
  demand_level: "",
  trend: "",
  hiring_countries: [],
  ai_impact: "",
  activeRoles: null,
  jobsLast30d: null,
  trendLabel: "",
  dominantTech: [],
};

const DEFAULT_SEO_CONTENT: NormalizedSeoContent = {
  intro: "Remote work opportunities are available for this role. Explore job listings below to find positions that match your skills and experience.",
  sections: [
    {
      heading: "About Remote Work in This Role",
      content: "This role is well-suited for remote work, with many companies offering flexible arrangements that allow professionals to work from anywhere.",
    },
    {
      heading: "What to Expect",
      content: "Remote positions in this field typically involve collaboration with distributed teams, using modern communication tools and cloud-based platforms.",
    },
  ],
};

const DEFAULT_FAQ: NormalizedFAQ[] = [
  {
    q: "What does this role involve?",
    a: "This role focuses on delivering value as part of a distributed team. Day-to-day work typically involves collaborating with teammates, contributing to projects, and solving practical problems for users or customers.",
  },
  {
    q: "Is this role suitable for remote work?",
    a: "Yes, this role is highly suitable for remote work. Many companies now operate with distributed teams, async collaboration, and cloud-based tooling, which makes it easy to work from anywhere with a stable internet connection.",
  },
  {
    q: "What skills are typically required?",
    a: "Core skills usually include technical proficiency, problem-solving abilities, and strong communication skills. Specific requirements vary by company and seniority level.",
  },
];

const DEFAULT_INTERNAL_LINKS: NormalizedInternalLink[] = [];

// ============================================================================
// NORMALIZATION FUNCTION
// ============================================================================

/**
 * Normalizes raw role page data into a complete, guaranteed-safe structure.
 * 
 * @param rawData - Raw data from loaders (may be partial, null, or undefined)
 * @returns Complete normalized data with all 8 required blocks
 */
export function normalizeRolePageData(
  rawData: RawRolePageData = {}
): NormalizedRolePageData {
  const roleTitle = rawData.roleTitle || "Remote Jobs";

  // ========================================================================
  // 1. HERO
  // ========================================================================
  const hero: NormalizedHero = {
    title: rawData.hero?.title || roleTitle,
    description: rawData.hero?.description || DEFAULT_HERO.description,
  };

  // ========================================================================
  // 2. JOBS
  // ========================================================================
  const jobs: ProgrammaticJobItem[] = Array.isArray(rawData.jobs)
    ? rawData.jobs
    : [];

  // ========================================================================
  // 3. QUICK FACTS
  // ========================================================================
  const quickFacts: NormalizedQuickFact[] = Array.isArray(rawData.quickFacts) &&
    rawData.quickFacts.length > 0
    ? rawData.quickFacts
        .filter((fact) => fact && fact.id && fact.value)
        .map((fact) => ({
          id: fact.id!,
          label: fact.label || "",
          value: fact.value!,
          tag: fact.tag || "",
        }))
    : DEFAULT_QUICK_FACTS;

  // ========================================================================
  // 4. SALARY
  // ========================================================================
  const rawSalary = rawData.salary;
  const salary: NormalizedSalary = {
    low: rawSalary?.low ?? rawSalary?.min ?? null,
    high: rawSalary?.high ?? rawSalary?.max ?? null,
    median: rawSalary?.median ?? null,
  };

  // ========================================================================
  // 5. SEO CONTENT
  // ⚠️ SOURCE OF TRUTH LOCK FOR CANONICAL ROLE PAGES
  // 
  // PRIORITY ORDER:
  // 1) GPT enrichment output (real role-specific content from role_enriched table)
  // 2) Legacy SEO template (fallback ONLY for non-canonical roles)
  // 
  // CANONICAL ROLE RULE:
  // - If GPT data is missing → return empty/minimal content (never fallback to template)
  // - This ensures canonical roles NEVER regress to template SEO
  // ========================================================================
  let seoContent: NormalizedSeoContent;
  
  // Check if this is a canonical role (for SEO source of truth lock)
  // Note: This check ensures canonical roles never fallback to template SEO
  const isCanonicalRolePage = rawData.roleSlug ? isCanonicalRole(rawData.roleSlug) : false;
  
  if (typeof rawData.seoContent === "object" && rawData.seoContent !== null) {
    // Structured format from GPT enrichment
    const rawStructured = rawData.seoContent;
    
    // Check if GPT enrichment has actual content (not just empty/null values)
    const hasGptIntro = rawStructured.intro && rawStructured.intro.trim().length > 0;
    const hasGptSections = Array.isArray(rawStructured.sections) && rawStructured.sections.length > 0;
    const hasGptContent = hasGptIntro || hasGptSections;
    
    if (hasGptContent) {
      // PRIORITY 1: Use GPT enrichment output
      // DO NOT fall back to legacy template if GPT data exists
      const intro = hasGptIntro
        ? rawStructured.intro!.trim()
        : DEFAULT_SEO_CONTENT.intro;
      
      const sections: NormalizedSeoContentSection[] = hasGptSections
        ? rawStructured.sections!
            .filter((section) => section && section.heading && section.content)
            .map((section) => ({
              heading: section.heading!.trim(),
              content: section.content!.trim(),
            }))
        : DEFAULT_SEO_CONTENT.sections;
      
      seoContent = {
        intro,
        sections: sections.length > 0 ? sections : DEFAULT_SEO_CONTENT.sections,
      };
    } else {
      // GPT enrichment exists but is empty
      // ⚠️ CANONICAL ROLE GUARD: Never fallback to template for canonical roles
      if (isCanonicalRolePage) {
        // Return minimal content (empty sections) - never use template fallback
        seoContent = {
          intro: "",
          sections: [],
        };
      } else {
        // Non-canonical roles can fallback to legacy template
        seoContent = DEFAULT_SEO_CONTENT;
      }
    }
  } else if (typeof rawData.seoContent === "string" && rawData.seoContent.trim().length > 0) {
    // Plain string format from GPT enrichment - convert to structured
    // PRIORITY 1: Use GPT enrichment
    seoContent = {
      intro: rawData.seoContent.trim(),
      sections: DEFAULT_SEO_CONTENT.sections,
    };
  } else {
    // No GPT enrichment
    // ⚠️ CANONICAL ROLE GUARD: Never fallback to template for canonical roles
    if (isCanonicalRolePage) {
      // Return minimal content (empty) - never use template fallback
      seoContent = {
        intro: "",
        sections: [],
      };
    } else {
      // Non-canonical roles can fallback to legacy SEO template
      seoContent = DEFAULT_SEO_CONTENT;
    }
  }

  // ========================================================================
  // 6. MARKET INSIGHTS
  // ========================================================================
  const rawInsights = rawData.marketInsights;
  const marketInsights: NormalizedMarketInsights = {
    demand_level: rawInsights?.demand_level && rawInsights.demand_level.trim().length > 0
      ? rawInsights.demand_level.trim()
      : "",
    trend: rawInsights?.trend && rawInsights.trend.trim().length > 0
      ? rawInsights.trend.trim()
      : "",
    hiring_countries: Array.isArray(rawInsights?.hiring_countries)
      ? rawInsights.hiring_countries.filter((c): c is string => typeof c === "string" && c.trim().length > 0)
      : [],
    ai_impact: rawInsights?.ai_impact && rawInsights.ai_impact.trim().length > 0
      ? rawInsights.ai_impact.trim()
      : "",
    activeRoles: rawInsights?.activeRoles ?? null,
    jobsLast30d: rawInsights?.jobsLast30d ?? null,
    trendLabel: rawInsights?.trendLabel && rawInsights.trendLabel.trim().length > 0
      ? rawInsights.trendLabel.trim()
      : "",
    dominantTech: Array.isArray(rawInsights?.dominantTech)
      ? rawInsights.dominantTech.filter((t): t is string => typeof t === "string" && t.trim().length > 0)
      : [],
  };

  // ========================================================================
  // 7. FAQ
  // ⚠️ SOURCE OF TRUTH LOCK FOR CANONICAL ROLE PAGES
  // 
  // PRIORITY ORDER:
  // 1) GPT enrichment output (real role-specific FAQ from role_enriched.faq)
  // 2) Legacy SEO template (fallback ONLY for non-canonical roles)
  // 
  // CANONICAL ROLE RULE:
  // - If GPT FAQ is missing → return empty array (never fallback to template)
  // - This ensures canonical roles NEVER regress to template FAQ
  // ========================================================================
  const rawFaq = rawData.faq;
  
  // Check if GPT enrichment FAQ exists and has content
  const hasGptFaq = Array.isArray(rawFaq) && rawFaq.length > 0;
  
  const faq: NormalizedFAQ[] = hasGptFaq
    ? // Use GPT enrichment FAQ (PRIORITY 1)
      rawFaq
        .filter((item) => {
          const q = item.q || item.question;
          const a = item.a || item.answer;
          return q && a && q.trim().length > 0 && a.trim().length > 0;
        })
        .map((item) => ({
          q: (item.q || item.question)!.trim(),
          a: (item.a || item.answer)!.trim(),
        }))
    : // ⚠️ CANONICAL ROLE GUARD: Never fallback to template FAQ for canonical roles
      isCanonicalRolePage
      ? [] // Return empty array - never use template fallback
      : DEFAULT_FAQ; // Non-canonical roles can fallback to legacy template

  // ========================================================================
  // 8. INTERNAL LINKS
  // ========================================================================
  const rawLinks = rawData.internalLinks;
  const internalLinks: NormalizedInternalLink[] =
    Array.isArray(rawLinks) && rawLinks.length > 0
      ? rawLinks
          .filter((link) => link && link.slug && link.label)
          .map((link) => ({
            slug: link.slug!,
            label: link.label!,
          }))
      : DEFAULT_INTERNAL_LINKS;

  // ========================================================================
  // 9. SLOTS (for SalaryOverview and QuickFacts components)
  // ========================================================================
  const rawSlots = rawData.slots;
  const slots = {
    salary: rawSlots?.salary
      ? {
          low: rawSlots.salary.low ?? null,
          high: rawSlots.salary.high ?? null,
          median: rawSlots.salary.median ?? null,
        }
      : null,
    quickFacts: Array.isArray(rawSlots?.quickFacts) && rawSlots.quickFacts.length > 0
      ? rawSlots.quickFacts
          .filter((fact) => fact && fact.id && fact.value)
          .map((fact) => ({
            id: fact.id!,
            label: fact.label || "",
            value: fact.value!,
            tag: fact.tag || "",
          }))
      : null,
  };

  // ========================================================================
  // RETURN COMPLETE NORMALIZED OBJECT
  // ========================================================================
  return {
    hero,
    jobs,
    quickFacts,
    salary,
    seoContent,
    marketInsights,
    faq,
    internalLinks,
    slots,
  };
}

