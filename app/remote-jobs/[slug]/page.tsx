// app/remote-jobs/[slug]/page.tsx

import "../role-tokens.css";

import type { Metadata } from "next";
import { notFound } from "next/navigation";

// 🔹 Phase 40: Canonical Role Guard
import { CANONICAL_ROLE_SLUG_SET } from "@/lib/programmatic/data/roles.config";

// 🔹 Phase 40: Skill & Category Allowlist
import { SKILL_CATEGORY_SLUG_SET } from "@/lib/remoteJobsConfig";

// 🔹 Keyword Engine (Phase 10–12)
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import { generateKeywordMetadata } from "@/lib/programmatic/metadata/keywordMetadata";

// 🔹 Phase 40: Keyword Page Activation
import { KEYWORDS_WAVE_1 } from "@/lib/programmatic/data/keywords-wave1";
import KeywordRoleTemplate from "@/lib/programmatic/templates/KeywordRoleTemplate";
import type { RoleContent } from "@/lib/programmatic/ui-mapper/schema";

// 🔹 Phase 40: Skill & Category Pages (Aggregation Layout)
import { RemoteJobsCategoryRootPage } from "./_components/remote-jobs-category-root-page";

// 🔹 RoleFactory + RoleTemplate (Phase 6 layout canggih)
import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";
import { buildRoleMetadata } from "@/lib/programmatic/seo/role-metadata";

// 🔹 Hybrid Role Page - Insights UI + SEO Blocks
import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";
import { loadSeoBlocks } from "@/lib/programmatic/slots/load-seo-blocks";
import { RoleInsightsSection } from "./components/insights-ui/RoleInsightsSection";
import { SeoSection } from "./components/seo-blocks/SeoSection";

// 🔹 UI Mapper v1 (Phase 31) - DISABLED, back to stable layout
import { ensureRoleEnriched } from "@/lib/programmatic/role/ensureRoleEnriched";
import RoleOverviewBlock from "@/app/sandbox/programmatic/components/role/RoleOverviewBlock";
import SkillsBlock from "@/app/sandbox/programmatic/components/role/SkillsBlock";
import MarketSignalsBlock from "@/app/sandbox/programmatic/components/role/MarketSignalsBlock";
import QuickFactsBlock from "@/app/sandbox/programmatic/components/role/QuickFactsBlock";

// 🔹 JSON-LD Schema (Phase 12)
import { buildRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

type PageParams = {
  params: Promise<{
    slug: string;
  }>;
};

// --------------------------------------------------
// CLEAN OVERVIEW + STRIP HEADERS HELPERS (LEGACY – masih dipakai di keyword fallback)
// --------------------------------------------------

const HEADER_LABELS = [
  "Software Engineer",
  "Remote Software Engineer",
  "Product Manager",
  "Remote Product Manager",
  "Role Overview",
  "Key Responsibilities",
  "Required Skills",
  "Required Skills & Qualifications",
  "Benefits of Remote Work",
  "Market Facts",
  "Market Signals",
  "Related Roles",
  "FAQ",
];

function makeCleanOverview(md: string) {
  if (!md) return "";

  const lines = md
    .split("\n")
    .map((l) => l.trim())
    // drop header labels or empty lines
    .filter((l) => l.length > 0 && !HEADER_LABELS.includes(l));

  const joined = lines.join(" ");
  const sentences = joined.split(/(?<=[.!?])\s+/);

  const picked = sentences.slice(0, 2).join(" ");

  return picked.trim();
}

function stripHeaderLines(md: string) {
  const headerSet = new Set(HEADER_LABELS.map((h) => h.toLowerCase()));

  return md
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !headerSet.has(l.toLowerCase()))
    .join("\n")
    .trim();
}

// NEW Universal Section Extractor (masih dipakai di fallback keyword)
function extractSection(md: string, header: string) {
  if (!md) return "";

  const headers = [
    "Role Overview",
    "Key Responsibilities",
    "Required Skills",
    "Benefits of Remote Work",
    "Market Facts",
    "Market Signals",
    "Related Roles",
    "FAQ",
  ];

  // Normalize markdown into lines
  const lines = md.split("\n").map((l) => l.trim());

  // Find index of the requested header
  const startIndex = lines.findIndex((l) =>
    l.toLowerCase().startsWith(header.toLowerCase()),
  );

  if (startIndex === -1) return "";

  // Find the next header to know where this section ends
  let endIndex = lines.length;
  for (let i = startIndex + 1; i < lines.length; i++) {
    if (headers.some((h) => lines[i].toLowerCase().startsWith(h.toLowerCase()))) {
      endIndex = i;
      break;
    }
  }

  const section = lines.slice(startIndex + 1, endIndex).join("\n").trim();
  return section;
}

// --------------------------------------------------
// FIXED SLUG MAP (NEW REMOTE SLUG → OLD CANONICAL ROLEFACTORY SLUG)
// --------------------------------------------------
const LEGACY_SLUG_MAP: Record<string, string> = {
  "remote-software-engineer": "software-engineer",
  "remote-product-manager": "product-manager",
  "remote-project-manager": "project-manager",
  "remote-customer-support": "customer-support",
  "remote-content-writer": "content-writer",

  "remote-frontend-developer": "frontend-engineer",
  "remote-backend-developer": "backend-developer",
  "remote-fullstack-developer": "fullstack-developer",

  "remote-ux-ui-designer": "ux-designer",
  "remote-product-designer": "graphic-designer",
};

// Reverse mapping for keyword → role insights
const KEYWORD_TO_ROLE_SLUG: Record<string, string> = {};
Object.entries(LEGACY_SLUG_MAP).forEach(([newSlug, oldSlug]) => {
  KEYWORD_TO_ROLE_SLUG[oldSlug] = newSlug;
});

// Map incoming slugs to old canonical slugs used in RoleFactory
function resolveSlug(raw: string): string {
  if (LEGACY_SLUG_MAP[raw]) {
    return LEGACY_SLUG_MAP[raw];
  }
  return raw;
}

// 🔑 Phase 40: Helper to find keyword by slug
function findKeyword(slug: string) {
  return KEYWORDS_WAVE_1.find((k) => k.slug === slug) ?? null;
}

// --------------------------------------------------
// METADATA GENERATOR (HYBRID)
// --------------------------------------------------

export async function generateMetadata({ params }: PageParams): Promise<Metadata> {
  const { slug } = await params;
  const resolvedSlug = resolveSlug(slug);

  // 1) RoleFactory branch (layout canggih)
  const roleConfig = getRoleConfig(resolvedSlug);
  if (roleConfig) {
    const meta = buildRoleMetadata(resolvedSlug);

    return {
      title: meta.title,
      description: meta.description,
      openGraph: {
        ...meta.openGraph,
        url: `https://www.workanywhere.pro/remote-jobs/${resolvedSlug}`,
        type: "website",
      },
      twitter: {
        ...meta.twitter,
        card: "summary",
      },
      alternates: {
        canonical: `/remote-jobs/${roleConfig.slug}`,
      },
    };
  }

  // 2) Keyword metadata (Phase 10–12)
  const keyword = getKeywordData(resolvedSlug);
  if (keyword) {
    return generateKeywordMetadata(keyword);
  }

  // 3) Generic fallback (unknown slug)
  return {
    title: "Remote Jobs | WorkAnywhere.pro",
    description:
      "Find curated remote jobs from verified companies worldwide. Updated daily.",
  };
}

// --------------------------------------------------
// PAGE COMPONENT (HYBRID LAYOUT)
// --------------------------------------------------
// 1) Kalau slug ada di RoleFactory → pakai RoleTemplatePremium (layout role canggih).
// 2) Kalau tidak ada → pakai layout keyword Phase 12 (role-tokens).

// ISR: Revalidate setiap 30 menit (optimized for freshness + cache hit)
export const revalidate = 1800; // 30 minutes

export default async function RemoteJobsHybridPage({ params }: PageParams) {
  const { slug } = await params;

  // ⛔ PHASE 40: STRICT ROUTING GUARD
  // 1️⃣ ROLE PAGE (STRICT)
  if (CANONICAL_ROLE_SLUG_SET.has(slug)) {
    // Continue with role page rendering below
  }
  // 2️⃣ SKILL / CATEGORY PAGE (AGGREGATION)
  else if (SKILL_CATEGORY_SLUG_SET.has(slug)) {
    return <RemoteJobsCategoryRootPage slug={slug} page={1} />;
  }
  // 3️⃣ INVALID
  else {
    notFound();
  }

  const resolvedSlug = resolveSlug(slug);

  // 🔑 Phase 40 switch: keyword pages
  const keyword = findKeyword(slug);
  if (keyword) {
    // Load enriched data for the canonical role
    const enriched = await ensureRoleEnriched(keyword.canonicalRole);

    // PHASE 40: Canonical roles MUST always render (ensureRoleEnriched auto-seeds)
    // Only return 404 if truly no data AND not a canonical role
    if (!enriched && !CANONICAL_ROLE_SLUG_SET.has(slug)) {
      notFound();
    }

    // Map enriched data to RoleContent schema
    // For canonical roles, ensure we always have at least minimal overview
    const safeEnriched = enriched || { overview: "", skills: [], signals: [], salary: null };
    const overview = safeEnriched.overview || (CANONICAL_ROLE_SLUG_SET.has(slug) ? `Overview for ${slug} is being prepared.` : "");
    const roleContent: RoleContent = {
      overview,
      responsibilities: [], // Keyword pages don't show responsibilities
      skills: safeEnriched.skills || [],
      marketFacts: safeEnriched.salary
        ? {
            salaryMin: safeEnriched.salary.min,
            salaryMax: safeEnriched.salary.max,
            region: "Global remote",
            tags: [],
            trendLabel: "Stable",
            activeRoles: null,
            velocity: null,
            topCompanies: [],
          }
        : undefined,
      marketSignals: Array.isArray(safeEnriched.signals)
        ? safeEnriched.signals.join(" ")
        : safeEnriched.signals || undefined,
      relatedRoles: [],
      salary: safeEnriched.salary,
    };

    return (
      <KeywordRoleTemplate keyword={keyword} roleContent={roleContent} />
    );
  }

  // 🔹 Load insights data (reuses logic from /insights page)
  const insightsData = await getRoleInsightsData(resolvedSlug);

  // 🔹 Load SEO blocks from slot engine (prewarmed slots from DB)
  const seoBlocks = await loadSeoBlocks(resolvedSlug);

  // 🔹 Helper: Check if SEO blocks have actual content
  const hasSeoContent =
    !!seoBlocks &&
    (
      (seoBlocks.faq && seoBlocks.faq.length > 0) ||
      !!seoBlocks.marketSignals ||
      !!seoBlocks.skillInsights ||
      !!seoBlocks.longForm
    );

  // 🔹 Load role_enriched data for UI Mapper v1
  const enriched = await ensureRoleEnriched(resolvedSlug);

  // PHASE 32: ensureRoleEnriched already returns mapped data (overview, skills, signals, etc.)
  // No need to call mapRoleEnriched again - it expects raw DB rows
  // PHASE 40: For canonical roles, ensure we always have at least minimal content
  const isCanonical = CANONICAL_ROLE_SLUG_SET.has(slug);
  const minimalOverview = isCanonical ? `Overview for ${slug} is being prepared.` : null;
  
  const mappedRole = enriched
    ? {
        overview: {
          title: null,
          summary: enriched.overview || enriched.summary || minimalOverview,
        },
        skills: enriched.skills || enriched.skill_insights || null,
        signals: null,
        quickfacts: null,
      }
    : isCanonical
    ? {
        overview: {
          title: null,
          summary: minimalOverview,
        },
        skills: null,
        signals: null,
        quickfacts: null,
      }
    : {
        overview: null,
        skills: null,
        signals: null,
        quickfacts: null,
      };

  // 🔹 PHASE 32: SAFE BRIDGE – Check if enriched content is ready
  const hasEnrichedContent = enriched?.overview || enriched?.skills?.length > 0;

  // 🔹 PHASE 40: Canonical roles MUST always render (even with minimal content)
  // ensureRoleEnriched always returns data (auto-seeds if missing), so canonical roles never 404
  // Only non-canonical roles that somehow pass the guard would hit this (shouldn't happen)
  if (!CANONICAL_ROLE_SLUG_SET.has(slug) && !insightsData && !hasSeoContent && !hasEnrichedContent) {
    notFound();
  }

  // Universal hybrid layout:
  // - Jika ada insights → pakai RoleInsightsSection + JSON-LD
  // - Jika tidak ada → skip, tapi tetap render UI Mapper + SEO blocks (jika ada)

  let jsonLd: string | null = null;

  if (insightsData) {
    const jobs = await loadProgrammaticJobsForRole(
      resolvedSlug as ProgrammaticRoleSlug,
    );

    jsonLd = buildRoleJsonLd({
      slug: resolvedSlug,
      roleName: insightsData.title,
      summary: insightsData.overview,
      metrics: {
        salaryLow: insightsData.salary.low,
        salaryHigh: insightsData.salary.high,
        salaryMedian: insightsData.salary.median,
        activeRoles: insightsData.metrics.activeRoles,
        jobsLast30d: insightsData.metrics.jobsLast30d,
        remoteStatus: insightsData.quickFacts.remoteStatus,
        trendLabel: insightsData.metrics.trendLabel,
      },
      skills: insightsData.keySkills,
      jobs,
    });
  }

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd }}
        />
      )}

      {/* Role insights */}
      {insightsData && <RoleInsightsSection data={insightsData} />}

      {/* Phase 32: Enriched content blocks (independent from insightsData) */}
      <div className="max-w-screen-xl mx-auto px-4 py-8">
        <div className="space-y-10">
          <RoleOverviewBlock data={mappedRole.overview} />
          <SkillsBlock data={mappedRole.skills} />
          <MarketSignalsBlock data={mappedRole.signals} />
          <QuickFactsBlock data={mappedRole.quickfacts} />
        </div>
      </div>

      {/* SEO blocks (lama) tetap dirender kalau ada */}
      {hasSeoContent && seoBlocks && <SeoSection blocks={seoBlocks} />}
    </>
  );
}
