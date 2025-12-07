// app/sandbox/editorial-dashboard/page.tsx

import { getEditorialScores } from "@/lib/programmatic/editorial/getEditorialScores";
import Link from "next/link";

export const dynamic = "force-dynamic";

/**
 * Phase 25 — STEP 2
 * Editorial Intelligence v1 — Dashboard Table
 */

export default async function EditorialDashboardPage() {
  const scores = await getEditorialScores(100);

  // Dedupe: hanya ambil 1 record terbaru per slug
  const latestBySlug = new Map<string, (typeof scores)[number]>();
  for (const row of scores) {
    if (!latestBySlug.has(row.slug)) {
      latestBySlug.set(row.slug, row);
    }
  }

  const deduped = Array.from(latestBySlug.values());

  // Sort terburuk dulu → paling perlu perbaikan
  const sorted = deduped.sort((a, b) => a.overall_score - b.overall_score);

  // -------------------- PATCH: EMPTY STATE --------------------
  if (sorted.length === 0) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold mb-4">
          🧠 Editorial Intelligence Dashboard (v1)
        </h1>

        <p className="text-gray-600">
          Tidak ada data di <code>editorial_queue</code>.  
          Jalankan orchestrator minimal 1 kali untuk mengisi data.
        </p>

        <Link
          href="/sandbox"
          className="mt-4 inline-block text-blue-600 hover:underline"
        >
          ← Back to Sandbox
        </Link>
      </div>
    );
  }
  // --------------------------------------------------------------

  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h1 className="text-3xl font-bold mb-6">
        🧠 Editorial Intelligence Dashboard (v1)
      </h1>

      <p className="text-gray-600 mb-6">
        Menampilkan {sorted.length} role berdasarkan skor Evaluator v2.
      </p>

      <div className="overflow-x-auto border border-neutral-800 rounded-lg bg-neutral-950/60">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-800 bg-neutral-900/80">
            <tr>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Role
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Overall
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Clarity
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Structure
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Depth
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                SEO
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Align
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Flags
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                Updated
              </th>
              <th className="p-3 text-left text-xs font-semibold tracking-wide text-neutral-300 uppercase">
                View
              </th>
            </tr>
          </thead>

          <tbody>
            {sorted.map((row) => {
              const scoreColor =
                row.overall_score === 0
                  ? "text-gray-400"
                  : row.overall_score < 5
                  ? "text-red-600 font-bold"
                  : row.overall_score < 7
                  ? "text-yellow-600 font-semibold"
                  : "text-green-600 font-semibold";

              return (
                <tr
                  key={`${row.slug}-${row.updated_at}`}
                  className="border-b border-neutral-900 hover:bg-neutral-900/80 transition-colors"
                >
                  <td className="p-3 text-neutral-100">{row.slug}</td>

                  <td className={`p-3 ${scoreColor}`}>
                    {row.overall_score.toFixed(2)}
                  </td>

                  <td className="p-3 text-neutral-100">{row.clarity_score}</td>
                  <td className="p-3 text-neutral-100">{row.structure_score}</td>
                  <td className="p-3 text-neutral-100">{row.factual_depth_score}</td>
                  <td className="p-3 text-neutral-100">{row.seo_score}</td>
                  <td className="p-3 text-neutral-100">{row.alignment_score}</td>

                  <td className="p-3">
                    {row.flags.length === 0 ? (
                      <span className="text-gray-400">—</span>
                    ) : (
                      <div className="flex flex-wrap gap-1">
                        {row.flags.map((f, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 text-xs rounded border border-red-500/40 bg-red-500/15 text-red-300"
                          >
                            {f}
                          </span>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="p-3 text-gray-400 text-xs">
                    {new Date(row.updated_at).toLocaleString()}
                  </td>

                  <td className="p-3">
                    <Link
                      href={`/sandbox/editorial-dashboard/${row.slug}`}
                      className="text-sky-400 hover:underline"
                    >
                      Details →
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <p className="mt-6 text-gray-500 text-xs">
        * Data berasal dari editorial_queue (read-only)
      </p>
    </div>
  );
}

