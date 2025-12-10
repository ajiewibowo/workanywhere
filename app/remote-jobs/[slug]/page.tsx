// app/remote-jobs/[slug]/page.tsx

import "../role-tokens.css";

import type { Metadata } from "next";

// 🔹 Keyword Engine (Phase 10–12)
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import { generateKeywordMetadata } from "@/lib/programmatic/metadata/keywordMetadata";

// 🔹 RoleFactory + RoleTemplate (Phase 6 layout canggih)
import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";
import { buildRoleMetadata } from "@/lib/programmatic/seo/role-metadata";

// 🔹 Hybrid Role Page - Insights UI + SEO Blocks
import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";
import { loadSeoBlocks } from "@/lib/programmatic/slots/load-seo-blocks";
import { RoleInsightsSection } from "./components/insights-ui/RoleInsightsSection";
import { SeoSection } from "./components/seo-blocks/SeoSection";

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
  const resolvedSlug = resolveSlug(slug);

  // 🔹 Load insights data (reuses logic from /insights page)
  const insightsData = await getRoleInsightsData(resolvedSlug);

  // 🔹 Load SEO blocks from slot engine (prewarmed slots from DB)
  const seoBlocks = await loadSeoBlocks(resolvedSlug);

  // 🔹 Cek apakah kita punya konten SEO yang beneran
  const hasSeoContent =
    !!seoBlocks &&
    (
      (seoBlocks.faq && seoBlocks.faq.length > 0) ||
      !!seoBlocks.marketSignals ||
      !!seoBlocks.skillInsights ||
      !!seoBlocks.longForm
    );

  // 1) Bener-bener nggak ada apa-apa → fallback full
  if (!insightsData && !hasSeoContent) {
    return (
      <div className="max-w-screen-xl mx-auto px-4 py-8 lg:py-12">
        <div className="text-center py-12">
          <h1 className="text-2xl font-semibold text-wa-text-primary mb-2">
            Content is being prepared
          </h1>
          <p className="text-wa-text-secondary">Please check back shortly.</p>
        </div>
      </div>
    );
  }

  // 2) Gak ada insights tapi SEO blocks ada → render SEO section saja
  if (!insightsData && hasSeoContent) {
    return (
      <>
        <SeoSection blocks={seoBlocks} />
      </>
    );
  }

  // 3) Insights ada → full hybrid layout seperti biasa
  const jobs = await loadProgrammaticJobsForRole(
    resolvedSlug as ProgrammaticRoleSlug,
  );

  const jsonLd = buildRoleJsonLd({
    slug: resolvedSlug,
    roleName: insightsData!.title,
    summary: insightsData!.overview,
    metrics: {
      salaryLow: insightsData!.salary.low,
      salaryHigh: insightsData!.salary.high,
      salaryMedian: insightsData!.salary.median,
      activeRoles: insightsData!.metrics.activeRoles,
      jobsLast30d: insightsData!.metrics.jobsLast30d,
      remoteStatus: insightsData!.quickFacts.remoteStatus,
      trendLabel: insightsData!.metrics.trendLabel,
    },
    skills: insightsData!.keySkills,
    jobs,
  });

  // 🔹 Render Hybrid Role Page: Insights UI + SEO Blocks
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
      <RoleInsightsSection data={insightsData!} />
      <SeoSection blocks={seoBlocks} />
    </>
  );
}
