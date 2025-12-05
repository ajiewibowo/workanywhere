// app/sandbox/programmatic/agent/page.tsx
// Sandbox: Phase 12 – Single & Batch Slug Enrichment Runner

import type { Metadata } from "next";

import { runEnrichmentForSlug } from "@/lib/programmatic/agent/run-enrichment-for-slug";
import {
  runEnrichmentBatch,
  getDefaultBatchSlugs,
} from "@/lib/programmatic/agent/run-enrichment-batch";
import { getKeywordData } from "@/lib/programmatic/data/keywords";
import type { KeywordData } from "@/lib/programmatic/agent/detection-engine";
import type { BatchItemResult } from "@/lib/programmatic/agent/run-enrichment-batch";
import type { Keyword } from "@/lib/programmatic/data/keywords";

export const metadata: Metadata = {
  title: "Programmatic Agent Sandbox – Enrichment Runner",
  description:
    "Sandbox untuk menjalankan Detection + Classification + Enrichment per slug atau batch kecil.",
};

interface AgentSandboxPageProps {
  searchParams: Promise<{
    slug?: string;
    debug?: string;
    batch?: string;
  }>;
}

/**
 * Adapt Keyword ke KeywordData untuk detection engine.
 */
function adaptKeywordToKeywordData(keyword: Keyword): KeywordData {
  return {
    slug: keyword.slug,
    overview: keyword.overview ?? keyword.description ?? "",
    problems: keyword.problems ?? [],
    getting_started: keyword.getting_started ?? [],
    core_skills: keyword.core_skills ?? [],
    typical_titles: keyword.typical_titles ?? [],
    ai_subqueries: keyword.ai_subqueries ?? [],
    faq_questions: keyword.faq_questions ?? keyword.faq ?? [],
    faq_answers: keyword.faq_answers ?? [],
    brand_context: keyword.brand_context ?? null,
    lastUpdatedISO: keyword.lastUpdatedISO ?? null,
  };
}

export default async function AgentSandboxPage(props: AgentSandboxPageProps) {
  const searchParams = await props.searchParams; // ⬅️ ini kuncinya
  const slug = (searchParams.slug ?? "").trim();
  const debug = searchParams.debug === "1";
  const batchMode = searchParams.batch === "1";

  // SINGLE MODE STATE
  let singleResult:
    | Awaited<ReturnType<typeof runEnrichmentForSlug>>
    | null = null;
  let singleError: string | null = null;

  // BATCH MODE STATE
  let batchResults:
    | Awaited<ReturnType<typeof runEnrichmentBatch>>
    | null = null;
  let batchError: string | null = null;
  let batchSlugs: string[] = [];

  // --- SINGLE SLUG EXECUTION ---
  if (slug && !batchMode) {
    const keyword = getKeywordData(slug);

    if (!keyword) {
      singleError = `Keyword not found for slug="${slug}". Pastikan slug ada di keywords.ts.`;
    } else {
      try {
        const keywordData = adaptKeywordToKeywordData(keyword);
        singleResult = await runEnrichmentForSlug(slug, keywordData, {
          debug,
          persist: true,
        });
      } catch (err) {
        singleError =
          err instanceof Error
            ? err.message
            : "Unknown error while running enrichment hook.";
      }
    }
  }

  // --- BATCH EXECUTION (MAX 10 SLUG) ---
  if (batchMode) {
    batchSlugs = getDefaultBatchSlugs(10);

    try {
      batchResults = await runEnrichmentBatch(batchSlugs, {
        debug,
        persist: true,
        limit: 10,
      });
    } catch (err) {
      batchError =
        err instanceof Error
          ? err.message
          : "Unknown error while running batch enrichment.";
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8">
        {/* Header */}
        <header className="border-b border-zinc-800 pb-4">
          <h1 className="text-xl font-semibold tracking-tight text-zinc-50">
            Programmatic Agent Sandbox
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Detection → Classification → Enrichment (Phase 12) untuk{" "}
            <span className="font-mono">/remote-jobs/[slug]</span>.
          </p>
        </header>

        {/* Single Runner Form */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            Single Slug Runner
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Jalankan engine untuk satu slug spesifik.
          </p>

          <form
            className="mt-3 flex flex-col gap-3 md:flex-row md:items-end"
            method="GET"
          >
            <input type="hidden" name="batch" value="0" />
            <div className="flex-1">
              <label
                htmlFor="slug"
                className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500"
              >
                Role Slug
              </label>
              <input
                id="slug"
                name="slug"
                defaultValue={slug}
                placeholder="contoh: remote-product-manager"
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none ring-0 focus:border-zinc-400"
              />
              <p className="mt-1 text-xs text-zinc-500">
                Slug harus ada di{" "}
                <span className="font-mono">keywords.ts</span>.
              </p>
            </div>

            <div className="flex flex-col gap-2 md:w-40">
              <label
                htmlFor="debug"
                className="text-xs font-medium uppercase tracking-[0.16em] text-zinc-500"
              >
                Debug
              </label>
              <select
                id="debug"
                name="debug"
                defaultValue={debug ? "1" : "0"}
                className="mt-1 w-full rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-100 outline-none ring-0 focus:border-zinc-400"
              >
                <option value="0">Off</option>
                <option value="1">On</option>
              </select>
            </div>

            <button
              type="submit"
              className="mt-2 inline-flex items-center justify-center rounded-lg border border-zinc-600 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-white md:mt-0"
            >
              Run Single
            </button>
          </form>

          {/* Single Status / Result */}
          <div className="mt-4">
            {!slug && !batchMode && (
              <p className="text-sm text-zinc-400">
                Masukkan slug lalu klik{" "}
                <span className="font-semibold">Run Single</span>.
              </p>
            )}

            {singleError && (
              <p className="text-sm text-red-400">Error: {singleError}</p>
            )}

            {singleResult && (
              <SingleResultView result={singleResult} />
            )}
          </div>
        </section>

        {/* Batch Runner */}
        <section className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-4">
          <h2 className="text-sm font-semibold text-zinc-100">
            Batch Runner (Top 10 Slugs)
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            Jalankan engine untuk maksimal{" "}
            <span className="font-mono">10</span> slug pertama dari{" "}
            <span className="font-mono">KEYWORDS</span>. Cocok untuk QA cepat.
          </p>

          <form className="mt-3 flex items-center gap-3" method="GET">
            <input type="hidden" name="batch" value="1" />
            <input type="hidden" name="debug" value={debug ? "1" : "0"} />
            <button
              type="submit"
              className="inline-flex items-center justify-center rounded-lg border border-zinc-600 bg-zinc-50 px-4 py-2 text-sm font-medium text-zinc-950 transition hover:bg-white"
            >
              Run Batch (10)
            </button>
            <p className="text-xs text-zinc-500">
              Debug: {debug ? "ON" : "OFF"} (ikut dari pilihan di atas).
            </p>
          </form>

          {/* Batch Status / Result */}
          <div className="mt-4">
            {batchMode && !batchResults && !batchError && (
              <p className="text-sm text-zinc-400">
                Menjalankan batch untuk{" "}
                <span className="font-mono">
                  {batchSlugs.join(", ") || "0 slugs"}
                </span>
                …
              </p>
            )}

            {batchError && (
              <p className="text-sm text-red-400">Error: {batchError}</p>
            )}

            {batchMode && batchResults && (
              <BatchResultsView results={batchResults} />
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/**
 * Komponen kecil untuk render hasil Single Runner
 */
function SingleResultView({
  result,
}: {
  result: Awaited<ReturnType<typeof runEnrichmentForSlug>>;
}) {
  return (
    <div className="mt-3 text-sm text-zinc-300">
      <div className="flex flex-wrap items-center gap-2">
        <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-100">
          slug: <span className="font-mono">{result.slug}</span>
        </span>
        <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-100">
          source: {result.source}
        </span>
        {result.reason && (
          <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-100">
            reason: {result.reason}
          </span>
        )}
        <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-100">
          severity: {result.classification.severityScore}
        </span>
        <span className="rounded-full bg-zinc-800 px-3 py-1 text-xs font-medium text-zinc-100">
          anomalies: {result.anomalies.length}
        </span>
      </div>

      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold text-zinc-300">
            Classification Flags
          </h3>
          <ul className="mt-1 space-y-1 text-xs text-zinc-400">
            <FlagItem
              label="contentDepth"
              value={result.classification.flags.contentDepth}
            />
            <FlagItem
              label="structure"
              value={result.classification.flags.structure}
            />
            <FlagItem
              label="freshness"
              value={result.classification.flags.freshness}
            />
            <FlagItem
              label="enrichmentNeeded"
              value={result.classification.flags.enrichmentNeeded}
            />
            <FlagItem
              label="uxReadability"
              value={result.classification.flags.uxReadability}
            />
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold text-zinc-300">Anomalies</h3>
          {result.anomalies.length === 0 ? (
            <p className="mt-1 text-xs text-zinc-500">
              Tidak ada anomaly terdeteksi.
            </p>
          ) : (
            <ul className="mt-1 space-y-1 text-xs text-zinc-400">
              {result.anomalies.map((a, idx) => (
                <li key={`${a.type}-${idx}`}>
                  <span className="font-mono text-zinc-300">{a.type}</span>{" "}
                  <span className="text-zinc-500">sev={a.severity}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4">
        <h3 className="text-xs font-semibold text-zinc-300">
          Enrichment (Expert Insight)
        </h3>
        {result.enrichment?.expertInsight ? (
          <div className="mt-1 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3 text-xs text-zinc-200">
            <p className="whitespace-pre-wrap">
              {result.enrichment.expertInsight.content}
            </p>
          </div>
        ) : (
          <p className="mt-1 text-xs text-zinc-500">
            Tidak ada expertInsight di enrichment (mungkin skipped / belum
            perlu).
          </p>
        )}
      </div>

      <div className="mt-4">
        <h3 className="text-xs font-semibold text-zinc-300">
          Raw Result (JSON)
        </h3>
        <pre className="mt-1 max-h-80 overflow-auto rounded-lg bg-zinc-950/80 p-3 text-[11px] leading-snug text-zinc-300">
          {JSON.stringify(result, null, 2)}
        </pre>
      </div>
    </div>
  );
}

/**
 * Komponen kecil untuk render hasil Batch Runner
 */
function BatchResultsView({ results }: { results: BatchItemResult[] }) {
  return (
    <div className="mt-3 text-sm text-zinc-300">
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/40">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-zinc-800 bg-zinc-900/60">
              <th className="px-3 py-2 font-medium text-zinc-300">Slug</th>
              <th className="px-3 py-2 font-medium text-zinc-300">Status</th>
              <th className="px-3 py-2 font-medium text-zinc-300">
                Severity
              </th>
              <th className="px-3 py-2 font-medium text-zinc-300">
                Anomalies
              </th>
            </tr>
          </thead>
          <tbody>
            {results.map((item) => {
              const severity =
                item.hookResult?.classification.severityScore ?? 0;
              const anomaliesCount =
                item.hookResult?.anomalies.length ?? 0;

              return (
                <tr
                  key={item.slug}
                  className="border-b border-zinc-900/60 last:border-none"
                >
                  <td className="px-3 py-2 font-mono text-[11px] text-zinc-200">
                    {item.slug}
                  </td>
                  <td className="px-3 py-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                        item.status === "ok"
                          ? "bg-emerald-500/10 text-emerald-400"
                          : item.status === "missing_keyword"
                          ? "bg-amber-500/10 text-amber-400"
                          : "bg-red-500/10 text-red-400"
                      }`}
                    >
                      {item.status}
                    </span>
                    {item.errorMessage && (
                      <div className="mt-1 text-[11px] text-zinc-500">
                        {item.errorMessage}
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2 text-xs text-zinc-300">
                    {severity}
                  </td>
                  <td className="px-3 py-2 text-xs text-zinc-300">
                    {anomaliesCount}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-xs text-zinc-500">
        Klik masing-masing slug di Single Runner (di atas) untuk inspeksi
        detail hasilnya.
      </p>
    </div>
  );
}

function FlagItem({ label, value }: { label: string; value: boolean }) {
  return (
    <li>
      {label}:{" "}
      <span className={value ? "text-emerald-400" : "text-zinc-500"}>
        {String(value)}
      </span>
    </li>
  );
}

