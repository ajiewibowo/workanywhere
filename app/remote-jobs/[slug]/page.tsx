// app/remote-jobs/[slug]/page.tsx
/**
 * ROLE PAGE — STRUCTURE LOCKED
 * Contract:
 * docs/contracts/role-page.contract.md
 *
 * DO NOT:
 * - change layout
 * - remove sections
 * - add conditional render
 */

import "../role-tokens.css";

import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";

// 🔹 Phase 40: Canonical Role Guard
import {
  findCanonicalRole,
  isCanonicalRoleEnabled,
} from "@/lib/programmatic/data/canonical-roles";

// 🔹 Role Aliases → Canonical Redirect
import { ROLE_ALIASES } from "@/lib/programmatic/data/canonical-roles/role-aliases";

// 🔹 Phase 40: Skill & Category Allowlist
import { SKILL_CATEGORY_SLUG_SET } from "@/lib/remoteJobsConfig";

// 🔹 Keyword Engine
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import { generateKeywordMetadata } from "@/lib/programmatic/metadata/keywordMetadata";

// 🔹 Phase 40: Keyword Page
import { KEYWORDS_WAVE_1 } from "@/lib/programmatic/data/keywords-wave1";
import KeywordRoleTemplate from "@/lib/programmatic/templates/KeywordRoleTemplate";
import type { RoleContent } from "@/lib/programmatic/ui-mapper/schema";

// 🔹 Category Pages
import { RemoteJobsCategoryRootPage } from "./_components/remote-jobs-category-root-page";

// 🔹 RoleFactory
import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import type { ProgrammaticRoleConfig as RoleFactoryConfig } from "@/lib/programmatic/role-factory/ProgrammaticRoleConfig";
import { buildRoleMetadata } from "@/lib/programmatic/seo/role-metadata";
import { normalizeRoleSlug } from "@/lib/programmatic/utils/normalize-role-slug";

// 🔹 Canonical Role Template
import { RoleTemplate } from "@/lib/programmatic/templates/__locked__/role-template";

// 🔹 JSON-LD
import { buildRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";

// 🔹 JOB LOADER
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import type { ProgrammaticRoleConfig, ProgrammaticRoleSlug } from "@/lib/programmatic/types";

// --------------------------------------------------

type PageParams = {
  params: Promise<{ slug: string }>;
};

// --------------------------------------------------

const LEGACY_SLUG_MAP: Record<string, string> = {
  "remote-software-engineer": "software-engineer",
  "remote-product-manager": "product-manager",
};

function resolveSlug(raw: string): string {
  return LEGACY_SLUG_MAP[raw] ?? raw;
}

function findKeyword(slug: string) {
  return KEYWORDS_WAVE_1.find((k) => k.slug === slug) ?? null;
}

/**
 * Classification gate: Determine page type from slug
 * Role check comes FIRST - skill/category cannot override role
 */
function classifyRemoteJobsSlug(slug: string): "role" | "skill" | "unknown" {
  // Canonical role slugs = ROLE PAGE
  if (isCanonicalRoleEnabled(slug)) {
    return "role";
  }

  // Skill / category aggregators
  if (SKILL_CATEGORY_SLUG_SET.has(slug)) {
    return "skill";
  }

  return "unknown";
}

/**
 * Map RoleFamilyId to RoleCategory for fallback roleConfig
 */
function mapFamilyToCategory(family: string): RoleFactoryConfig["category"] {
  const familyToCategoryMap: Record<string, RoleFactoryConfig["category"]> = {
    "software-engineering": "software-engineering",
    "data-analytics": "data",
    "machine-learning": "ai-ml",
    "product": "product",
    "design": "design",
    "marketing": "marketing",
    "business-operations": "operations",
    "customer-success": "customer-success",
    "sales": "sales",
    "infrastructure-it": "infra",
  };
  return familyToCategoryMap[family] ?? "other";
}

// --------------------------------------------------
// METADATA
// --------------------------------------------------

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  
  // Handle alias redirect in metadata (redirect happens in page component)
  // Return canonical page metadata for better SEO
  if (ROLE_ALIASES[slug]) {
    const canonicalSlug = ROLE_ALIASES[slug];
    const meta = buildRoleMetadata(canonicalSlug);
    return {
      ...meta,
      alternates: {
        canonical: `/remote-jobs/${canonicalSlug}`,
      },
    };
  }
  
  const resolvedSlug = resolveSlug(slug);

  const roleConfig = getRoleConfig(resolvedSlug);
  if (roleConfig) {
    const meta = buildRoleMetadata(resolvedSlug);
    return {
      title: meta.title,
      description: meta.description,
      alternates: {
        canonical: `/remote-jobs/${roleConfig.slug}`,
      },
    };
  }

  const keyword = getKeywordData(resolvedSlug);
  if (keyword) {
    return generateKeywordMetadata(keyword);
  }

  return {
    title: "Remote Jobs | WorkAnywhere.pro",
    description: "Find curated remote jobs worldwide.",
  };
}

// --------------------------------------------------
// PAGE
// --------------------------------------------------

export const revalidate = 1800;

/**
 * ROUTING CONTRACT (LOCKED):
 * - Canonical role slugs are defined in canonical-roles/roles.ts and canonical-roles/staged-roles.ts
 * - Non-canonical role slugs MUST redirect via ROLE_ALIASES
 * - Non-canonical & non-alias slugs MUST 404
 */
export default async function RemoteJobsHybridPage({ params }: PageParams) {
  const { slug } = await params;

  // 1) Alias redirect (SEO-correct) - MUST be before canonical check
  if (ROLE_ALIASES[slug]) {
    redirect(`/remote-jobs/${ROLE_ALIASES[slug]}`);
  }

  // Classification gate: Determine page type
  const pageType = classifyRemoteJobsSlug(slug);

  if (pageType === "skill") {
    return <RemoteJobsCategoryRootPage slug={slug} page={1} />;
  }

  if (pageType === "unknown") {
    notFound();
  }

  // ↓↓↓ ONLY ROLE PAGE PASSES THIS LINE ↓↓↓

  const resolvedSlug = resolveSlug(slug);
  const normalizedSlug = normalizeRoleSlug(resolvedSlug);

  // Get role config - try from roles.config.ts first
  let roleConfig: RoleFactoryConfig | null = getRoleConfig(normalizedSlug);

  // Fallback: If no roleConfig but slug is canonical, create from canonical role data
  if (!roleConfig) {
    const canonicalRole = findCanonicalRole(normalizedSlug);
    if (canonicalRole) {
      // Create fallback roleConfig from canonical role data (RoleFactory format)
      roleConfig = {
        slug: canonicalRole.slug,
        title: canonicalRole.label,
        category: mapFamilyToCategory(canonicalRole.family),
        seoTitle: `${canonicalRole.label} Remote Jobs`,
        seoDescription: `Find remote ${canonicalRole.label} opportunities from global companies.`,
        canonicalUrl: `/remote-jobs/${canonicalRole.slug}`,
      };
    } else {
      // Should not happen if guard is correct, but defensive check
      notFound();
    }
  }

  // Skip keyword check for canonical roles - they should always render RoleTemplate
  // Keyword pages are separate routes with different slug patterns

  // Build template config - use roleConfig data, with SEO fallbacks
  const seo = resolveSeoForRole(roleConfig);
  const templateConfig: ProgrammaticRoleConfig = {
    slug: roleConfig.slug as ProgrammaticRoleSlug,
    label: roleConfig.title,
    h1: roleConfig.title,
    seoTitle: seo.title,
    seoDescription: seo.description,
    path: `/remote-jobs/${roleConfig.slug}`,
    canonicalUrl: `https://www.workanywhere.pro/remote-jobs/${roleConfig.slug}`,
  };

  // Load jobs - always required
  const jobs = await loadProgrammaticJobsForRole(
    roleConfig.slug as ProgrammaticRoleSlug,
  );

  // Import normalizeRolePageData and data helpers
  const { normalizeRolePageData } = await import("@/lib/role-page/normalizeRolePageData");
  const { getQuickFactsForRole } = await import("@/lib/programmatic/data/role-quick-facts");
  const { getInternalLinksForRole } = await import("@/lib/programmatic/data/role-internal-links");
  const { getRoleSalary } = await import("@/lib/programmatic/data/salary-static");
  const { getRoleMetrics } = await import("@/lib/programmatic/data/role-metrics");
  const { loadRoleSlotsFromDB } = await import("@/lib/programmatic/slots/persistence");
  const { normalizeSlots } = await import("@/lib/programmatic/loader/normalize-slots");
  const { supabaseAdmin } = await import("@/lib/supabase/admin");

  // Gather data for normalization (DO NOT use getRoleInsightsData - it calls buildUIBlocksForRole)
  const quickFactsData = getQuickFactsForRole(normalizedSlug);
  const internalLinksData = getInternalLinksForRole(normalizedSlug);
  const salaryData = getRoleSalary(normalizedSlug);
  const metrics = await getRoleMetrics(normalizedSlug);

  // Load enriched role data from role_enriched table (GPT-4o-mini enrichment output)
  const { data: enrichedRow } = await supabaseAdmin
    .from("role_enriched")
    .select("hero, summary, long_form, market_signals, skill_insights, faq, slots")
    .eq("slug", normalizedSlug)
    .maybeSingle();

  // Normalize slots data if available (handles camelCase/snake_case variations)
  const slotsData = enrichedRow?.slots ? normalizeSlots(enrichedRow.slots) : null;

  // Dev-only sanity log: SEO source tracking for canonical roles
  if (process.env.NODE_ENV === "development") {
    const hasGptData = !!(
      enrichedRow?.long_form ||
      enrichedRow?.skill_insights ||
      enrichedRow?.market_signals ||
      (enrichedRow?.faq && Array.isArray(enrichedRow.faq) && enrichedRow.faq.length > 0) ||
      slotsData?.longForm ||
      slotsData?.skillInsights ||
      slotsData?.marketSignals ||
      (slotsData?.faq && slotsData.faq.length > 0)
    );
    console.log(`[ROLE_PAGE_SEO_SOURCE] ${normalizedSlug} = ${hasGptData ? "GPT" : "EMPTY"}`);
  }

  // Extract GPT enrichment data with proper priority:
  // 1) GPT enrichment output (real role-specific content)
  // 2) Legacy SEO template (fallback only)
  
  // Helper: Convert array or string to string
  const toString = (value: unknown): string | null => {
    if (!value) return null;
    if (typeof value === "string" && value.trim().length > 0) return value.trim();
    if (Array.isArray(value) && value.length > 0) {
      const parts = value
        .filter((s: unknown) => typeof s === "string" && s.trim().length > 0)
        .map((s: string) => s.trim());
      return parts.length > 0 ? parts.join("\n\n") : null;
    }
    return null;
  };

  // Build seoContent from GPT enrichment
  // Priority: GPT enrichment > legacy SEO template fallback
  const enrichedSeoContent = (() => {
    // Extract GPT enrichment fields from role_enriched table
    // Priority: slots column > direct columns (slots is normalized format)
    const longForm = toString(slotsData?.longForm ?? enrichedRow?.long_form);
    const summary = toString(enrichedRow?.summary);
    const hero = toString(enrichedRow?.hero);
    const marketSignals = toString(slotsData?.marketSignals ?? enrichedRow?.market_signals);
    const skillInsights = toString(slotsData?.skillInsights ?? enrichedRow?.skill_insights);
    
    // Check if we have ANY GPT enrichment data
    const hasGptEnrichment = !!(longForm || summary || hero || marketSignals || skillInsights);
    
    // If no GPT enrichment exists, return null to trigger legacy fallback in normalizeRolePageData
    if (!hasGptEnrichment) {
      return null;
    }
    
    // Build intro from GPT enrichment (priority: long_form > summary > hero)
    const intro = longForm || summary || hero || null;
    
    // Build sections from GPT enrichment data
    // These will be extracted by RoleTemplate into separate SeoBlocks fields
    const sections: Array<{ heading: string; content: string }> = [];
    
    // Add long form as section if available and not already used as intro
    // (If longForm is used as intro, it's already in the intro field)
    if (longForm && intro !== longForm) {
      sections.push({
        heading: "About This Role",
        content: longForm,
      });
    }
    
    // Add skill insights section (extracted as seoContent.skillInsights)
    if (skillInsights) {
      sections.push({
        heading: "Key Skills",
        content: skillInsights,
      });
    }
    
    // Add market signals section (extracted as seoContent.marketSignals)
    if (marketSignals) {
      sections.push({
        heading: "Market Insights",
        content: marketSignals,
      });
    }
    
    return {
      intro: intro || null,
      sections: sections.length > 0 ? sections : undefined,
    };
  })();

  // Map enriched FAQ data from GPT enrichment (PRIORITY: GPT enrichment > legacy template)
  const enrichedFaq = (() => {
    // Try slots FAQ first (normalized format from GPT enrichment)
    if (slotsData?.faq && Array.isArray(slotsData.faq) && slotsData.faq.length > 0) {
      return slotsData.faq
        .filter((item) => item.q && item.a && item.q.trim() && item.a.trim())
        .map((item) => ({
          q: item.q.trim(),
          a: item.a.trim(),
        }));
    }
    
    // Try direct column FAQ from GPT enrichment
    if (enrichedRow?.faq && Array.isArray(enrichedRow.faq)) {
      return enrichedRow.faq
        .map((item: any) => ({
          q: item.q || item.question || "",
          a: item.a || item.answer || "",
        }))
        .filter((item: any) => item.q && item.a && item.q.trim() && item.a.trim())
        .map((item: any) => ({
          q: item.q.trim(),
          a: item.a.trim(),
        }));
    }
    
    // Return null to trigger legacy fallback in normalizeRolePageData
    return null;
  })();

  // Extract slots data for SalaryOverview and QuickFacts components
  // Use raw slots from DB (enrichedRow.slots) as it has the full structure
  const rawSlots = enrichedRow?.slots as any;
  const slotsForNormalization = rawSlots
    ? {
        salary: rawSlots.salary
          ? {
              low: rawSlots.salary.low ?? rawSlots.salary.usd_min ?? null,
              high: rawSlots.salary.high ?? rawSlots.salary.usd_max ?? null,
              median: rawSlots.salary.median ?? null,
            }
          : null,
        quickFacts: rawSlots.quickFacts && Array.isArray(rawSlots.quickFacts) && rawSlots.quickFacts.length > 0
          ? rawSlots.quickFacts.map((fact: any) => ({
              id: fact.id || fact.label || "",
              label: fact.label || "",
              value: fact.value || "",
              tag: fact.tag || "",
            }))
          : null,
      }
    : null;

  const rawRolePageData = {
    hero: {
      title: roleConfig.title,
      description: enrichedRow?.hero || enrichedRow?.summary || null,
    },
    jobs,
    quickFacts: quickFactsData.length > 0 ? quickFactsData.map(fact => ({
      id: fact.id,
      label: fact.label,
      value: fact.value,
      tag: fact.tag,
    })) : null,
    salary: salaryData ? {
      low: salaryData.min,
      high: salaryData.max,
      median: null,
    } : null,
    seoContent: enrichedSeoContent,
    marketInsights: {
      demand_level: "",
      trend: metrics.trendLabel || "",
      hiring_countries: [],
      ai_impact: "",
      activeRoles: metrics.activeRoles,
      jobsLast30d: metrics.jobsLast30d,
      trendLabel: metrics.trendLabel || "",
      dominantTech: metrics.dominantTech || [],
    },
    faq: enrichedFaq,
    internalLinks: internalLinksData.moreInRole.length > 0 ? internalLinksData.moreInRole.map(link => ({
      slug: link.slug.replace(/^\/remote-jobs\//, ""),
      label: link.label,
    })) : null,
    roleTitle: roleConfig.title,
    roleSlug: normalizedSlug, // Pass slug for canonical role detection
    slots: slotsForNormalization,
  };

  // Normalize data using schema-driven normalizer
  const normalizedData = normalizeRolePageData(rawRolePageData);

  // Build JSON-LD schema using normalized data
  let jsonLd: string | null = null;
  jsonLd = buildRoleJsonLd({
    slug: normalizedSlug,
    roleName: normalizedData.hero.title,
    summary: normalizedData.hero.description,
    metrics: {
      activeRoles: normalizedData.marketInsights.activeRoles,
      jobsLast30d: normalizedData.marketInsights.jobsLast30d,
      trendLabel: normalizedData.marketInsights.trendLabel,
    },
    skills: normalizedData.marketInsights.dominantTech,
    jobs,
  });

  // Always render the same RoleTemplate layout for all roles
  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      )}
      <RoleTemplate config={templateConfig} data={normalizedData} />
    </>
  );
}
