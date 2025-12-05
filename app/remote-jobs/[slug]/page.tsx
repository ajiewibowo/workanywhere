// app/remote-jobs/[slug]/page.tsx

import "../role-tokens.css";

import type { Metadata } from "next";
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import { getParentCategory } from "@/lib/programmatic/data/categoryMap";
import { generateKeywordMetadata } from "@/lib/programmatic/metadata/keywordMetadata";
import {
  GettingStartedBlock,
  SkillsBlock,
  TitlesBlock,
  SubqueryAnswerBlock,
  FreshnessBlock,
  BrandContextBlock,
} from "@/lib/programmatic/templates/role-blocks";
import { RoleJobsCta } from "@/lib/programmatic/templates/role-cta";

// ⚠️ Next.js 15/16: params sekarang Promise
type PageParams = {
  params: Promise<{
    slug: string;
  }>;
};

// --------------------------------------------------
// METADATA GENERATOR
// --------------------------------------------------
export async function generateMetadata(
  { params }: PageParams
): Promise<Metadata> {
  // ⬇️ WAJIB: await params dulu
  const { slug } = await params;

  const keyword = getKeywordData(slug);
  return generateKeywordMetadata(keyword);
}

// --------------------------------------------------
// PAGE COMPONENT
// --------------------------------------------------
export default async function KeywordPage({ params }: PageParams) {
  // ⬇️ WAJIB: await params dulu
  const { slug } = await params;

  const keyword = getKeywordData(slug);
  const parentCategory = getParentCategory(slug);

  if (!keyword) {
    return (
      <div className="remote-role-page max-w-3xl mx-auto py-20">
        <h1 className="text-2xl font-bold role-text-primary">Keyword Not Found</h1>
        <p className="mt-4 role-text-secondary">
          This keyword does not exist in the WorkAnywhere.pro canonical
          dictionary.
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
      </header>

      {/* -------------------------------------------------- */}
      {/* AI CANONICAL SUMMARY (PLACEHOLDER – Phase 11)      */}
      {/* -------------------------------------------------- */}
      <section id="ai-summary" className="space-y-3">
        <h2 className="mt-8 text-xs font-semibold tracking-[0.16em] text-zinc-400 uppercase">Overview</h2>
        <p className="mt-2 text-sm leading-relaxed text-zinc-200">
          {/* Placeholder Phase 11 */}
        </p>
      </section>

      {/* -------------------------------------------------- */}
      {/* PROBLEMS / PAIN POINTS BLOCK                       */}
      {/* -------------------------------------------------- */}
      <section id="problems" className="space-y-3">
        <h3 className="mt-6 text-xs font-semibold tracking-[0.16em] text-zinc-400 uppercase">Common Challenges</h3>
        {keyword.problems?.length ? (
          <ul className="mt-2 space-y-1">
            {keyword.problems.map((p: string, i: number) => (
              <li key={i} className="text-sm text-zinc-200">{p}</li>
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

        {keyword.faq?.length ? (
          <ul className="space-y-3">
            {keyword.faq.map((question: string, i: number) => (
              <li key={i} className="text-sm role-text-primary">
                <p className="font-medium">{question}</p>
                <p className="text-sm role-text-secondary">
                  {/* Placeholder AI-generated FAQ answers */}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm role-text-muted" />
        )}
      </section>

      {/* -------------------------------------------------- */}
      {/* JOB LIST BLOCK / CTA FALLBACK                      */}
      {/* -------------------------------------------------- */}
      <RoleJobsCta
        hasJobs={false}
        title={keyword.title}
        fallbackHref="/remote-jobs"
      />

      {/* -------------------------------------------------- */}
      {/* FRESHNESS + BRAND CONTEXT                          */}
      {/* -------------------------------------------------- */}
      <FreshnessBlock />
      <BrandContextBlock />

      {/* -------------------------------------------------- */}
      {/* INTERNAL NAVIGATION / RELATED LINKS                */}
      {/* -------------------------------------------------- */}
      <footer className="pt-8 border-t border-zinc-200 dark:border-zinc-700 space-y-3">
        {keyword.related_keywords?.length ? (
          <p className="text-xs role-text-muted">
            Related keywords:{" "}
            <span className="font-medium">
              {keyword.related_keywords.join(", ")}
            </span>
          </p>
        ) : null}

        {keyword.related_categories?.length ? (
          <p className="text-xs role-text-muted">
            Related categories:{" "}
            <span className="font-medium">
              {keyword.related_categories.join(", ")}
            </span>
          </p>
        ) : null}
      </footer>
    </div>
  );
}
