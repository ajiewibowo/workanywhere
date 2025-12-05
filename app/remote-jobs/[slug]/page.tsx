// app/remote-jobs/[slug]/page.tsx

import type { Metadata } from "next";
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import { getParentCategory } from "@/lib/programmatic/data/categoryMap";
import { generateKeywordMetadata } from "@/lib/programmatic/metadata/keywordMetadata";
import { JobListForKeywordBlock } from "@/lib/programmatic/block-composer/job-list-for-keyword";

type PageParams = {
  params: {
    slug: string;
  };
};

// --------------------------------------------------
// METADATA GENERATOR
// --------------------------------------------------
export async function generateMetadata(
  { params }: PageParams
): Promise<Metadata> {
  const keyword = getKeywordData(params.slug);

  return generateKeywordMetadata(keyword);
}

// --------------------------------------------------
// PAGE COMPONENT
// --------------------------------------------------
export default async function KeywordPage({ params }: PageParams) {
  const keyword = getKeywordData(params.slug);
  const parentCategory = getParentCategory(params.slug);

  if (!keyword) {
    return (
      <div className="max-w-3xl mx-auto py-20">
        <h1 className="text-2xl font-bold">Keyword Not Found</h1>
        <p className="mt-4 text-gray-600">
          This keyword does not exist in the WorkAnywhere.pro canonical
          dictionary.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-12 space-y-12">
      {/* -------------------------------------------------- */}
      {/* HERO SECTION                                       */}
      {/* -------------------------------------------------- */}
      <header className="space-y-4">
        <h1 className="text-3xl font-bold tracking-tight">
          {keyword.title}
        </h1>

        {parentCategory && (
          <p className="text-xs uppercase tracking-wide text-gray-500">
            Category:{" "}
            <span className="font-semibold">{parentCategory}</span>
          </p>
        )}

        <p className="text-gray-700 text-base leading-relaxed">
          {keyword.description}
        </p>
      </header>

      {/* -------------------------------------------------- */}
      {/* AI CANONICAL SUMMARY (PLACEHOLDER  Phase 11)      */}
      {/* -------------------------------------------------- */}
      <section id="ai-summary" className="space-y-3">
        <h2 className="text-xl font-semibold">Overview</h2>
        <p className="text-gray-700 text-sm leading-relaxed">
          {/*
            Placeholder:
            Nanti akan diisi oleh LLM Enrichment Engine (Phase 11)
            dengan canonical summary berbasis embeddings & job market data.
          */}
        </p>
      </section>

      {/* -------------------------------------------------- */}
      {/* PROBLEMS / PAIN POINTS BLOCK                      */}
      {/* -------------------------------------------------- */}
      <section id="problems" className="space-y-3">
        <h2 className="text-xl font-semibold">Common Challenges</h2>
        {keyword.problems?.length ? (
          <ul className="list-disc ml-6 text-gray-700 text-sm space-y-1">
            {keyword.problems.map((p: string, i: number) => (
              <li key={i}>{p}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-600">
            {/* Optional: fallback jika belum ada problems */}
          </p>
        )}
      </section>

      {/* -------------------------------------------------- */}
      {/* AI SUBQUERY BLOCKS (Atomic H3 Sections)           */}
      {/* -------------------------------------------------- */}
      <section id="subqueries" className="space-y-6">
        <h2 className="text-xl font-semibold">Key Questions & Insights</h2>

        {keyword.ai_subqueries?.map((q: string, i: number) => (
          <article key={i} className="space-y-2">
            <h3 className="font-semibold text-base">
              {q}
            </h3>
            <p className="text-gray-700 text-sm leading-relaxed">
              {/*
                Placeholder:
                Nanti akan diisi AI answer per subquery (Phase 11).
              */}
            </p>
          </article>
        ))}
      </section>

      {/* -------------------------------------------------- */}
      {/* FAQ SECTION                                        */}
      {/* -------------------------------------------------- */}
      <section id="faq" className="space-y-4">
        <h2 className="text-xl font-semibold">FAQ</h2>

        {keyword.faq?.length ? (
          <ul className="space-y-3">
            {keyword.faq.map((question: string, i: number) => (
              <li key={i} className="text-sm text-gray-800">
                <p className="font-medium">{question}</p>
                <p className="text-gray-600 text-sm">
                  {/*
                    Placeholder:
                    Nanti akan diisi AI-generated FAQ answers.
                  */}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-600">
            {/* Optional: fallback jika belum ada FAQ */}
          </p>
        )}
      </section>

      {/* -------------------------------------------------- */}
      {/* JOB LIST BLOCK (pakai JobListForKeywordBlock)      */}
      {/* -------------------------------------------------- */}
      <section id="job-list" className="space-y-3">
        <h2 className="text-xl font-semibold">Remote Jobs</h2>
        <JobListForKeywordBlock keyword={keyword} />
      </section>

      {/* -------------------------------------------------- */}
      {/* INTERNAL NAVIGATION / RELATED LINKS                */}
      {/* -------------------------------------------------- */}
      <footer className="pt-8 border-t border-gray-200 space-y-3">
        {keyword.related_keywords?.length ? (
          <p className="text-xs text-gray-600">
            Related keywords:{" "}
            <span className="font-medium">
              {keyword.related_keywords.join(", ")}
            </span>
          </p>
        ) : null}

        {keyword.related_categories?.length ? (
          <p className="text-xs text-gray-600">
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
