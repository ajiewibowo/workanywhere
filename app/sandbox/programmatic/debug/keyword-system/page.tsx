// app/sandbox/programmatic/debug/keyword-system/page.tsx

import { normalizeQuery, getPrimaryToken } from "@/lib/programmatic/search/normalizeQuery";
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import { getParentCategory } from "@/lib/programmatic/data/categoryMap";
import { generateKeywordMetadata } from "@/lib/programmatic/metadata/keywordMetadata";

const NORMALIZER_TESTS = [
  "Senior Software Engineer Remote",
  "Virtual Assistant (Remote Job)",
  "No Experience Remote Work",
  "Customer Support Chat Agent",
  "Project Manager Remote Europe",
  "Frontend Developer - React Remote",
  "Python Developer (AI/ML Remote)"
];

const KEYWORD_SLUGS = [
  "entry-level-remote-jobs",
  "no-experience-remote-jobs",
  "remote-virtual-assistant",
  "remote-frontend-developer",
  "remote-marketing-jobs",
  "remote-ux-ui-designer"
];

export default function DebugKeywordSystemPage() {
  const normalizerResults = NORMALIZER_TESTS.map((q) => ({
    input: q,
    tokens: normalizeQuery(q),
    primary: getPrimaryToken(q)
  }));

  const keywordResults = KEYWORD_SLUGS.map((slug) => {
    const k = getKeywordData(slug);
    return {
      slug,
      title: k?.title,
      intent: k?.intent,
      parentCategory: getParentCategory(slug),
      problems: k?.problems
    };
  });

  const sampleKeyword = getKeywordData("remote-frontend-developer");
  const sampleMeta = sampleKeyword ? generateKeywordMetadata(sampleKeyword) : null;

  return (
    <div className="max-w-4xl mx-auto py-10 space-y-10">
      <h1 className="text-2xl font-bold mb-4">
        Debug – Canonical Keyword System
      </h1>

      {/* NORMALIZER */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">1) Normalizer Tests</h2>
        <p className="text-sm text-gray-600">
          QA untuk <code>normalizeQuery()</code> dan{" "}
          <code>getPrimaryToken()</code>.
        </p>
        <div className="mt-3 space-y-3 text-sm font-mono bg-gray-900 text-gray-100 p-4 rounded-lg overflow-auto">
          {normalizerResults.map((row, idx) => (
            <div key={idx} className="border-b border-gray-700 pb-2 mb-2">
              <div>INPUT : {row.input}</div>
              <div>TOKENS: {JSON.stringify(row.tokens)}</div>
              <div>PRIMARY: {JSON.stringify(row.primary)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* KEYWORD + CATEGORY */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">2) Keyword + Category Lookup</h2>
        <p className="text-sm text-gray-600">
          QA untuk <code>getKeywordData()</code> dan{" "}
          <code>getParentCategory()</code>.
        </p>
        <div className="mt-3 space-y-3 text-sm font-mono bg-gray-900 text-gray-100 p-4 rounded-lg overflow-auto">
          {keywordResults.map((row, idx) => (
            <div key={idx} className="border-b border-gray-700 pb-2 mb-2">
              <div>SLUG   : {row.slug}</div>
              <div>TITLE  : {row.title}</div>
              <div>INTENT : {row.intent}</div>
              <div>PARENT : {row.parentCategory}</div>
              <div>PROBLEMS: {JSON.stringify(row.problems)}</div>
            </div>
          ))}
        </div>
      </section>

      {/* METADATA */}
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">3) Metadata Generator</h2>
        <p className="text-sm text-gray-600">
          QA untuk <code>generateKeywordMetadata()</code> dengan sample slug{" "}
          <code>"remote-frontend-developer"</code>.
        </p>

        <div className="mt-3 text-sm font-mono bg-gray-900 text-gray-100 p-4 rounded-lg overflow-auto">
          {sampleMeta ? (
            <pre>{JSON.stringify(sampleMeta, null, 2)}</pre>
          ) : (
            <div>Sample keyword not found.</div>
          )}
        </div>
      </section>
    </div>
  );
}
