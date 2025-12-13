// lib/programmatic/slots/fallback-seo-blocks.ts

import type { SeoBlocks } from "./load-seo-blocks";
import { CANONICAL_ROLE_SLUG_SET } from "../data/roles.config";
import { rolesConfig } from "../data/roles.config";

/**
 * Slug normalization map for -engineer vs -developer variants
 * Used to find the correct rolesConfig entry
 */
const SLUG_NORMALIZATION_MAP: Record<string, string> = {
  "frontend-engineer": "frontend-developer",
  "backend-engineer": "backend-developer",
  "fullstack-engineer": "fullstack-developer",
  "full-stack-engineer": "fullstack-developer",
};

/**
 * Generate fallback SEO blocks for canonical roles without enriched database content.
 *
 * IMPORTANT PRINCIPLES:
 * - This is a FALLBACK ONLY - enriched DB content always takes priority
 * - Only activates for roles in CANONICAL_ROLE_SLUG_SET
 * - Uses existing rolesConfig data (deterministic, role-specific)
 * - No LLM calls, no external dependencies
 * - Ensures ALL canonical roles have consistent SEO blocks
 *
 * WHY THIS EXISTS:
 * Before: SEO blocks only showed if role had been manually enriched via CLI
 * After: All canonical roles get fallback content until enriched
 *
 * @param slug - The canonical role slug (e.g., "software-engineer", "qa-engineer")
 * @returns SeoBlocks with fallback content
 */
export function generateFallbackSeoBlocks(slug: string): SeoBlocks {
  // Verify this is actually a canonical role
  if (!CANONICAL_ROLE_SLUG_SET.has(slug)) {
    console.warn("[FALLBACK_SEO] Attempted for non-canonical role:", slug);
    return {
      faq: [],
      careerPathways: [],
      skillInsights: null,
      marketSignals: null,
      longForm: null,
    };
  }

  // Normalize slug to match rolesConfig keys
  const normalizedSlug = SLUG_NORMALIZATION_MAP[slug] || slug;
  const config = rolesConfig[normalizedSlug];

  if (!config) {
    // Role is canonical but doesn't have extended config
    // Generate minimal fallback based on slug alone
    console.warn("[FALLBACK_SEO] No rolesConfig found for:", slug, "(normalized:", normalizedSlug, ")");
    return generateMinimalFallback(slug);
  }

  const roleTitle = config.title;

  // ===== 1. FAQ BLOCK =====
  // Generate 3 essential questions every role should answer
  const faq = [
    {
      question: `What does a remote ${roleTitle} do?`,
      answer: config.description || `A ${roleTitle} works remotely on specialized tasks in their field.`,
    },
    {
      question: `What is the typical salary range for a ${roleTitle}?`,
      answer: config.salary_range
        ? `Remote ${roleTitle} positions typically range from $${config.salary_range.min.toLocaleString()} to $${config.salary_range.max.toLocaleString()} ${config.salary_range.currency} annually, depending on experience and location.`
        : `Salary varies based on experience, location, and company size.`,
    },
    {
      question: `What skills are needed for a ${roleTitle} role?`,
      answer: config.skill_clusters && config.skill_clusters.length > 0
        ? `Key skills include ${config.skill_clusters.slice(0, 3).join(", ")}, and related technical expertise.`
        : `Technical skills and domain expertise are essential for this role.`,
    },
  ];

  // ===== 2. SKILL INSIGHTS BLOCK =====
  // Use skill_clusters - join with double newlines for proper spacing
  const skillInsights = config.skill_clusters && config.skill_clusters.length > 0
    ? config.skill_clusters.slice(0, 5).join("\n\n")
    : null;

  // ===== 3. MARKET SIGNALS BLOCK =====
  // Use market_insights to create 2-3 bullet points
  let marketSignals: string | null = null;
  if (config.market_insights) {
    const signals: string[] = [];

    // Demand level signal
    if (config.market_insights.demand_level) {
      const demandText = config.market_insights.demand_level === 'high'
        ? 'Strong and growing demand'
        : config.market_insights.demand_level === 'medium'
        ? 'Steady demand'
        : 'Emerging opportunities';
      signals.push(`${demandText} for remote ${roleTitle} roles globally`);
    }

    // Market trend
    if (config.market_insights.trend) {
      signals.push(config.market_insights.trend);
    }

    // AI impact
    if (config.market_insights.ai_impact) {
      signals.push(config.market_insights.ai_impact);
    }

    if (signals.length > 0) {
      marketSignals = signals.join("\n\n");
    }
  }

  // ===== 4. LONG FORM CONTENT =====
  // Create 2-paragraph overview using available data
  const longForm = buildLongFormContent(roleTitle, config);

  console.log("[FALLBACK_SEO][GENERATED]", slug, {
    faqCount: faq.length,
    hasSkillInsights: !!skillInsights,
    hasMarketSignals: !!marketSignals,
    hasLongForm: !!longForm,
  });

  return {
    faq,
    careerPathways: [], // Will be populated when related roles are wired
    skillInsights,
    marketSignals,
    longForm,
  };
}

/**
 * Build long-form content (1-2 paragraphs) for role overview
 */
function buildLongFormContent(roleTitle: string, config: any): string | null {
  const paragraphs: string[] = [];

  // Paragraph 1: Role description + remote work context
  if (config.description) {
    const remoteContext = `Remote ${roleTitle} positions offer the flexibility to work from anywhere while contributing to global teams. ${config.description}`;
    paragraphs.push(remoteContext);
  }

  // Paragraph 2: Market context or quick facts
  if (config.market_insights && config.market_insights.trend) {
    paragraphs.push(config.market_insights.trend);
  } else if (config.quick_facts && config.quick_facts.length > 0) {
    paragraphs.push(config.quick_facts[0]);
  }

  return paragraphs.length > 0 ? paragraphs.join("\n\n") : null;
}

/**
 * Generate absolute minimal fallback when rolesConfig is missing
 * This should rarely happen for canonical roles
 */
function generateMinimalFallback(slug: string): SeoBlocks {
  // Convert slug to title (e.g., "software-engineer" → "Software Engineer")
  const roleTitle = slug
    .split("-")
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

  return {
    faq: [
      {
        question: `What is a ${roleTitle}?`,
        answer: `A ${roleTitle} is a professional role in the remote work landscape. This page will be updated with detailed information soon.`,
      },
      {
        question: `How do I find remote ${roleTitle} jobs?`,
        answer: `Browse our job listings above to discover remote ${roleTitle} opportunities from companies worldwide.`,
      },
    ],
    careerPathways: [],
    skillInsights: null,
    marketSignals: null,
    longForm: `Remote ${roleTitle} opportunities are available for professionals seeking flexible work arrangements. This role page is being enhanced with detailed insights and market data.`,
  };
}
