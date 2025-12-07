// app/sandbox/editorial-dashboard/[slug]/page.tsx

import { getEditorialScores } from "@/lib/programmatic/editorial/getEditorialScores";
import Link from "next/link";

export const dynamic = "force-dynamic";

/**
 * Phase 25 — STEP 3
 * Editorial Intelligence v1 — Role Detail Page
 */

export default async function EditorialDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // fetch all records then filter
  const all = await getEditorialScores(200);
  const record = all.find((r) => r.slug === slug);

  if (!record) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">Role Not Found</h1>
        <Link href="/sandbox/editorial-dashboard" className="text-blue-600">
          ← Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto text-neutral-100">
      <Link
        href="/sandbox/editorial-dashboard"
        className="text-blue-600 hover:underline mb-6 inline-block"
      >
        ← Back to Dashboard
      </Link>

      <h1 className="text-3xl font-bold mb-2">{record.slug}</h1>
      <p className="text-gray-500 text-sm mb-6">
        Last updated: {new Date(record.updated_at).toLocaleString()}
      </p>

      {/* SCORING SECTION */}
      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-3">Evaluator Scores</h2>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="p-4 border border-neutral-800 rounded-md bg-neutral-900/70 text-sm text-neutral-100">
            <strong>Overall Score:</strong>{" "}
            <span
              className={
                record.overall_score < 5
                  ? "text-red-600 font-bold"
                  : record.overall_score < 7
                  ? "text-yellow-600 font-bold"
                  : "text-green-600 font-bold"
              }
            >
              {record.overall_score.toFixed(2)}
            </span>
          </div>

          <div className="p-4 border border-neutral-800 rounded-md bg-neutral-900/70 text-sm text-neutral-100">
            <strong>Clarity:</strong> {record.clarity_score}
          </div>

          <div className="p-4 border border-neutral-800 rounded-md bg-neutral-900/70 text-sm text-neutral-100">
            <strong>Structure:</strong> {record.structure_score}
          </div>

          <div className="p-4 border border-neutral-800 rounded-md bg-neutral-900/70 text-sm text-neutral-100">
            <strong>Factual Depth:</strong> {record.factual_depth_score}
          </div>

          <div className="p-4 border border-neutral-800 rounded-md bg-neutral-900/70 text-sm text-neutral-100">
            <strong>SEO Score:</strong> {record.seo_score}
          </div>

          <div className="p-4 border border-neutral-800 rounded-md bg-neutral-900/70 text-sm text-neutral-100">
            <strong>Alignment:</strong> {record.alignment_score}
          </div>
        </div>
      </section>

      {/* FLAGS */}
      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-3">Flags</h2>
        <div className="flex flex-wrap gap-2">
          {record.flags.length === 0 ? (
            <span className="text-gray-400 text-sm">No flags</span>
          ) : (
            record.flags.map((f, i) => (
              <span
                key={i}
                className="px-2 py-1 rounded bg-red-500/15 text-red-300 text-xs border border-red-500/40"
              >
                {f}
              </span>
            ))
          )}
        </div>
      </section>

      {/* REASONS */}
      <section className="mb-10">
        <h2 className="text-xl font-semibold mb-3">Evaluator Notes</h2>

        {record.reasons.length === 0 ? (
          <p className="text-gray-400 text-sm">No evaluator notes.</p>
        ) : (
          <ul className="list-disc ml-6 text-sm text-neutral-100 space-y-1">
            {record.reasons.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        )}
      </section>

      {/* DRAFT CONTENT */}
      <section className="mb-14">
        <h2 className="text-xl font-semibold mb-3">Draft Content</h2>
        <pre className="whitespace-pre-wrap text-sm p-4 border border-neutral-800 rounded-md bg-neutral-900/80 font-mono text-neutral-100 shadow-inner">
          {record.draft ?? "(no draft content saved)"}
        </pre>
      </section>

      <Link
        href="/sandbox/editorial-dashboard"
        className="text-blue-600 hover:underline"
      >
        ← Back to Dashboard
      </Link>
    </div>
  );
}

