// app/remote-jobs/[slug]/page.tsx

import "../role-tokens.css";

import type { Metadata } from "next";
import Link from "next/link";
import Markdown from "react-markdown";

// 🔹 Keyword Engine (Phase 10–12)
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import { getParentCategory } from "@/lib/programmatic/data/categoryMap";
import { generateKeywordMetadata } from "@/lib/programmatic/metadata/keywordMetadata";
import { resolveRoleOrCategoryPage } from "@/lib/programmatic/adapter/resolve-role-or-category";
import {
  GettingStartedBlock,
  SkillsBlock,
  TitlesBlock,
  SubqueryAnswerBlock,
  FreshnessBlock,
  BrandContextBlock,
} from "@/lib/programmatic/templates/role-blocks";
import { RoleJobsCta } from "@/lib/programmatic/templates/role-cta";

// 🔹 RoleFactory + RoleTemplate (Phase 6 layout canggih)
import { RoleTemplate } from "@/lib/programmatic/templates/role-template";
import { getRoleConfig, resolveSeoForRole } from "@/lib/programmatic/role-factory/RoleFactory";
import { loadProgrammaticJobsForRole } from "@/lib/programmatic/data-loader";
import { buildRoleMetadata, getRoleSemantic } from "@/lib/programmatic/seo/role-metadata";
import { stringifyRoleJsonLd } from "@/lib/programmatic/seo/role-jsonld";
import { stringifyRoleSchemaGraphForPage } from "@/lib/programmatic/seo/role-schema-composer";
import { loadEnrichedRoleContent } from "@/lib/programmatic/agent/role-content-loader";
import { cleanPhase28Templates } from "@/lib/programmatic/enrichment/phase28-template-cleaner";

// --------------------------------------------------
// TYPES
// --------------------------------------------------

// --------------------------------------------------
// HELPER: Check if enrichment block is empty
// --------------------------------------------------
function isEnrichmentBlockEmpty(md: string, header: string): boolean {
  const section = md.split(header)[1]?.split("##")[0] ?? "";
  return section.replace(/[^a-zA-Z0-9]/g, "").length < 10;
}

type PageParams = {
  params: Promise<{
    slug: string;
  }>;
};

// --------------------------------------------------
// LEGACY SLUG MAP (Phase 6–9 → Phase 10+)
// --------------------------------------------------

const LEGACY_SLUG_MAP: Record<string, string> = {
  // Old short slugs → canonical Phase 10+ slugs
  "software-engineer": "remote-software-engineer",
  "product-manager": "remote-product-manager",
  "project-manager": "remote-project-manager",
  "customer-support": "remote-customer-support",
  "content-writer": "remote-content-writer",

  "frontend-engineer": "remote-frontend-developer",
  "backend-developer": "remote-backend-developer",
  "fullstack-developer": "remote-fullstack-developer",

  // UX / design aliases
  "ux-designer": "remote-ux-ui-designer",
  "graphic-designer": "remote-product-designer",
};

const KEYWORD_TO_ROLE_SLUG: Record<string, string> = {};
Object.entries(LEGACY_SLUG_MAP).forEach(([legacy, canonical]) => {
  KEYWORD_TO_ROLE_SLUG[canonical] = legacy;
});

function resolveSlug(raw: string): string {
  return LEGACY_SLUG_MAP[raw] ?? raw;
}

// --------------------------------------------------
// METADATA GENERATOR (HYBRID)
// --------------------------------------------------
// 1) Coba RoleFactory dulu → metadata super kaya (Phase 6).
// 2) Kalau tidak ada, fallback ke Keyword Engine (Phase 12).
// 3) Kalau tetap tidak ada, fallback generic.

export async function generateMetadata(
  { params }: PageParams
): Promise<Metadata> {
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
// 1) Kalau slug ada di RoleFactory → pakai RoleTemplate (layout backend canggih dll).
// 2) Kalau tidak ada → pakai layout keyword Phase 12 (role-tokens).

export default async function RemoteJobsHybridPage({ params }: PageParams) {
  const { slug } = await params;
  const resolvedSlug = resolveSlug(slug);

  // 🔹 PANGGIL ORCHESTRATOR DI SINI, BUKAN DI DALAM if (roleConfig)
  const enriched = await loadEnrichedRoleContent(resolvedSlug);
  console.log("DEBUG_ENRICHED_PAGE", resolvedSlug, enriched.diagnostics);

  let cleanedMarkdown = cleanPhase28Templates(enriched.markdown ?? "");
  
  // Additional cleanup: remove fallback "unavailable" messages
  cleanedMarkdown = cleanedMarkdown
    .replace(/Remote demand.*unavailable\./gi, "")
    .replace(/Salary range data unavailable\./gi, "")
    .replace(/Hiring velocity data unavailable\./gi, "")
    .replace(/Typical tech stacks unavailable\./gi, "")
    .replace(/Max 120 words\./gi, "")
    .replace(/Max 80 words\./gi, "");

  // 1) ROLEFACTORY BRANCH (Phase 6 layout canggih)
  const roleConfig = getRoleConfig(resolvedSlug);

  if (roleConfig) {
    console.log("DEBUG_ROLE_BRANCH", resolvedSlug, roleConfig.slug);  
    const seo = resolveSeoForRole(roleConfig);

    const templateConfig = {
      slug: roleConfig.slug as any,
      label: roleConfig.title,
      h1: roleConfig.title,
      seoTitle: seo.title,
      seoDescription: seo.description,
      path: `/remote-jobs/${roleConfig.slug}`,
      canonicalUrl: `https://www.workanywhere.pro${seo.canonical}`,
    };

    const jobs = await loadProgrammaticJobsForRole(
      roleConfig.slug as any
    );

    const semantic = getRoleSemantic(resolvedSlug);

    const skillsFromSemantic =
      semantic && Array.isArray(semantic.coreSkills)
        ? (semantic.coreSkills as string[])
        : [];

    const skillsFromConfig = roleConfig.defaultFilters?.keywords ?? [];

    const mergedSkills = [...skillsFromSemantic, ...skillsFromConfig];

    const jsonLdString = stringifyRoleJsonLd({
      slug: roleConfig.slug,
      title: roleConfig.title,
      description: seo.description,
      skills: mergedSkills,
    });

    const uniqueSkills = Array.from(
      new Set(mergedSkills.map((s) => s.trim()).filter(Boolean))
    );

    const breadcrumbFaqJsonLd = stringifyRoleSchemaGraphForPage({
      slug: roleConfig.slug,
      title: roleConfig.title,
      skills: uniqueSkills,
      isRemoteNative: true,
    });

    return (
      <>
        {/* JSON-LD Schema for Occupation */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdString }}
        />

        {/* JSON-LD Schema for Breadcrumb + FAQ (@graph) */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: breadcrumbFaqJsonLd }}
        />

        {/* Role insights CTA (Phase 15B.2) */}
        <div className="max-w-[1152px] mx-auto px-4 lg:px-8 pt-10">
          <Link
            href={`/remote-jobs/${roleConfig.slug}/insights`}
            className="text-sm font-medium text-wa-primary hover:underline inline-block"
          >
            View detailed role insights →
          </Link>
        </div>

        <RoleTemplate config={templateConfig} jobs={jobs} />

        {/* 🔹 markdown AI hasil Phase 26–29 */}
        {cleanedMarkdown && 
         cleanedMarkdown.trim().length > 0 && (
          <section className="remote-role-page max-w-3xl mx-auto py-12">
            <div className="prose prose-invert max-w-none">
              <Markdown>{cleanedMarkdown}</Markdown>
            </div>
          </section>
        )}
      </>
    );
  }
  
// 2) CATEGORY FALLBACK CHECK (before keyword check)
const categoryResult = await resolveRoleOrCategoryPage(resolvedSlug);

if (categoryResult.found && categoryResult.html) {
  return (
    <div className="remote-role-page max-w-3xl mx-auto py-12">
      <div className="prose prose-invert max-w-none">
        <Markdown>{categoryResult.html}</Markdown>
      </div>
    </div>
  );
}

  // 3) KEYWORD BRANCH (Phase 10–12 role tokens)
  const keyword = getKeywordData(resolvedSlug);
  const parentCategory = getParentCategory(resolvedSlug);
  const insightsRoleSlug = KEYWORD_TO_ROLE_SLUG[resolvedSlug] ?? null;
  const hideInsightsCta = resolvedSlug === "remote-frontend-developer";

  if (!keyword) {
    // Use adapter's not found fallback HTML if available
    if (categoryResult.html) {
      return (
        <div className="remote-role-page max-w-3xl mx-auto py-12">
          <div className="prose prose-invert max-w-none">
            <Markdown>{categoryResult.html}</Markdown>
          </div>
        </div>
      );
    }
    // Default not found message
    return (
      <div className="remote-role-page max-w-3xl mx-auto py-20">
        <h1 className="text-2xl font-bold role-text-primary">Keyword Not Found</h1>
        <p className="mt-4 role-text-secondary">
          This keyword does not exist in the WorkAnywhere.pro canonical dictionary.
        </p>
      </div>
    );
  }

  return (
    <div className="remote-role-page max-w-3xl mx-auto py-12 space-y-12 text-zinc-900 dark:text-zinc-50">
      {/* -------------------------------------------------- */}
      {/* HERO SECTION                                       */}
      {/* -------------------------------------------------- */}
      <header className="space-y-4">
        <h1 className="text-3xl font-semibold text-zinc-50">
          {keyword.title}
        </h1>

        {parentCategory && (
          <p className="mt-1 text-xs text-zinc-400 uppercase tracking-[0.16em]">
            CATEGORY: {parentCategory}
          </p>
        )}

        <p className="mt-2 text-sm text-zinc-200">
          {keyword.description}
        </p>

        {insightsRoleSlug && !hideInsightsCta && (
          <div className="mt-3">
            <Link
              href={`/remote-jobs/${insightsRoleSlug}/insights`}
              className="inline-flex items-center gap-1 rounded-full border border-wa-primary/40 bg-wa-surface-2 px-3 py-1.5 text-xs font-medium text-wa-primary hover:bg-wa-primary hover:text-wa-surface-1 transition"
            >
              <span>View detailed role insights</span>
              <span aria-hidden>→</span>
            </Link>
          </div>
        )}
      </header>

      {/* -------------------------------------------------- */}
      {/* AI CANONICAL SUMMARY (PLACEHOLDER – Phase 11)      */}
      {/* -------------------------------------------------- */}
      <section id="ai-summary" className="space-y-3">
        <h2 className="mt-8 text-xs font-semibold tracking-[0.16em] text-zinc-400 uppercase">
          Overview
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {/* Placeholder Phase 11 */}
        </p>
      </section>

      {/* -------------------------------------------------- */}
      {/* PROBLEMS / PAIN POINTS BLOCK                       */}
      {/* -------------------------------------------------- */}
      <section id="problems" className="space-y-3">
        <h3 className="mt-6 text-xs font-semibold tracking-[0.16em] text-zinc-400 uppercase">
          Common Challenges
        </h3>
        {keyword.problems?.length ? (
          <ul className="mt-2 space-y-1">
            {keyword.problems.map((p: string, i: number) => (
              <li key={i} className="text-sm text-zinc-200">
                {p}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm role-text-muted" />
        )}
      </section>

      {/* -------------------------------------------------- */}
      {/* NEW: GETTING STARTED / SKILLS / TITLES             */}
      {/* -------------------------------------------------- */}
      <GettingStartedBlock keyword={keyword} />
      <SkillsBlock keyword={keyword} />
      <TitlesBlock keyword={keyword} />

      {/* -------------------------------------------------- */}
      {/* AI SUBQUERY BLOCKS (NOW WITH QUICK ANSWERS)        */}
      {/* -------------------------------------------------- */}
      <SubqueryAnswerBlock keyword={keyword} />

      {/* -------------------------------------------------- */}
      {/* FAQ SECTION                                        */}
      {/* -------------------------------------------------- */}
      <section id="faq" className="space-y-4">
        <h2 className="role-heading">FAQ</h2>
        {keyword.faq?.length && keyword.faq_answers?.length ? (
          <div className="space-y-3">
            {keyword.faq.map((q: string, i: number) => (
              <div key={i} className="role-surface rounded-xl p-4 border role-border">
                <p className="text-sm font-medium role-text-primary">
                  {q}
                </p>
                <p className="mt-2 text-sm role-text-secondary">
                  {keyword.faq_answers?.[i] ?? ""}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm role-text-muted" />
        )}
      </section>

      {/* -------------------------------------------------- */}
      {/* FRESHNESS & BRAND CONTEXT                          */}
      {/* -------------------------------------------------- */}
      <FreshnessBlock />
      <BrandContextBlock />

      {/* -------------------------------------------------- */}
      {/* CTA                                                */}
      {/* -------------------------------------------------- */}
      <RoleJobsCta hasJobs={false} title={keyword.title} />

      {/* 🔹 markdown AI hasil Phase 26–29 */}
      {cleanedMarkdown && 
       cleanedMarkdown.trim().length > 0 && (
        <section className="remote-role-page max-w-3xl mx-auto py-12">
          <div className="prose prose-invert max-w-none">
            <Markdown>{cleanedMarkdown}</Markdown>
          </div>
        </section>
      )}
    </div>
  );
}
