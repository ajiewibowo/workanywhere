// app/sandbox/programmatic/enrichment-preview/[slug]/page.tsx

import { notFound } from "next/navigation";
// Biarkan Cursor auto-fix path ini kalau sedikit beda di repo lo.
import { getEnrichmentForKeyword } from "@/lib/programmatic/ai-enrichment";

type PageProps = {
  params: Promise<{
    slug?: string;
  }>;
};

// Bentuk kira-kira dari engine Phase 11 (aman pakai optional)
type ExpertInsight = {
  id?: string;
  content?: string;
  sourcePrompt?: string;
};

type EnrichmentPayload = {
  flags?: {
    overviewThin?: boolean;
    problemsThin?: boolean;
    faqThin?: boolean;
    subqueriesThin?: boolean;
    genericContent?: boolean;
    weakSections?: string[];
    [key: string]: unknown;
  };
  weakSections?: string[];
  expertInsight?: ExpertInsight;
  error?: string;
  // sisanya kita biarkan sebagai unknown di raw JSON
};

// Force server-side rendering & fresh data
export const dynamic = "force-dynamic";

export default async function EnrichmentPreviewPage(props: PageProps) {
  const { slug } = await props.params;

  if (!slug) {
    notFound();
  }

  let enrichment: unknown = null;

  try {
    const result = await getEnrichmentForKeyword(slug);
    enrichment = result;
  } catch (error) {
    console.error("[EnrichmentPreview] Failed to get enrichment for slug:", slug, error);
    enrichment = {
      error: "Failed to load enrichment. Check server logs.",
    };
  }

  const data = (enrichment || {}) as EnrichmentPayload;
  const flags = data.flags || {};
  // weakSections bisa ada di flags.weakSections atau di top level (untuk backward compatibility)
  const weakSections = flags.weakSections || data.weakSections || [];
  const expertInsight = data.expertInsight || {};
  const errorMessage = data.error;

  const hasFlags = Object.keys(flags).length > 0;
  const hasWeakSections = weakSections.length > 0;
  const hasInsight = typeof expertInsight.content === "string" && expertInsight.content.trim().length > 0;

  const isErrorState = typeof errorMessage === "string" && errorMessage.length > 0;

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Sandbox – Enrichment Preview
        </h1>
        <p className="text-sm text-zinc-500">
          Preview hasil <code>getEnrichmentForKeyword("{slug}")</code> dari Phase 11 AI Enrichment
          Engine.
        </p>
      </header>

      {/* Error state (jika engine balikin error) */}
      {isErrorState && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold tracking-[0.16em] text-red-600 uppercase">
            Error
          </h2>
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            <p className="font-medium">Enrichment gagal dimuat.</p>
            <p className="mt-1 text-red-800">{errorMessage}</p>
            <p className="mt-2 text-xs text-red-700">
              Cek server logs atau jalankan kembali QA script untuk slug ini.
            </p>
          </div>
        </section>
      )}

      {/* Summary */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-600 uppercase">
          Summary
        </h2>
        <div className="rounded-lg border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm text-zinc-700">
          <p>
            <span className="font-medium">Slug:</span> <code>{slug}</code>
          </p>
          <p>
            <span className="font-medium">Insight available:</span>{" "}
            {hasInsight ? "✅ yes" : "⚠️ no (fallback / empty content)"}
          </p>
          {isErrorState && (
            <p className="mt-1 text-xs text-red-600">
              Engine dalam state error untuk slug ini. Lihat panel Error di atas.
            </p>
          )}
        </div>
      </section>

      {/* Flags */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-600 uppercase">
          Flags
        </h2>
        {hasFlags ? (
          <div className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            {Object.entries(flags)
              .filter(([key]) => key !== "weakSections")
              .map(([key, value]) => (
                <div
                  key={key}
                  className="flex items-center justify-between rounded-md border border-zinc-200 bg-white px-3 py-2"
                >
                  <span className="font-mono text-xs uppercase tracking-wide text-zinc-600">
                    {key}
                  </span>
                  <span className={value ? "text-emerald-600" : "text-zinc-500"}>
                    {value ? "true" : "false"}
                  </span>
                </div>
              ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">Tidak ada flags yang terdeteksi.</p>
        )}
      </section>

      {/* Weak Sections */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-600 uppercase">
          Weak Sections
        </h2>
        {hasWeakSections ? (
          <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-700">
            {weakSections.map((section) => (
              <li key={section}>{section}</li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-500">
            Tidak ada <code>weakSections</code> yang direport oleh ThinContentDetector.
          </p>
        )}
      </section>

      {/* Expert Insight */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-600 uppercase">
          Expert Insight (LLM)
        </h2>
        {hasInsight ? (
          <div className="rounded-lg border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm leading-relaxed text-emerald-900 whitespace-pre-line">
            {expertInsight.content}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">
            <span className="font-medium">Belum ada expertInsight.content.</span>{" "}
            Ini bisa terjadi jika:
            <br />– tidak ada API key,
            <br />– engine masih mengembalikan placeholder,
            <br />– atau slug belum mendukung enrichment penuh.
          </p>
        )}
      </section>

      {/* Prompt (Debug) */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-600 uppercase">
          Prompt (Debug)
        </h2>
        <details className="rounded-lg border border-zinc-200 bg-zinc-50 p-3 text-sm">
          <summary className="cursor-pointer text-zinc-700">
            Lihat sourcePrompt (untuk prompt tuning)
          </summary>
          <pre className="mt-3 overflow-x-auto rounded bg-zinc-900/90 p-3 text-xs text-zinc-100">
            <code>
              {expertInsight.sourcePrompt
                ? expertInsight.sourcePrompt
                : "// Tidak ada sourcePrompt tersedia di payload ini."}
            </code>
          </pre>
        </details>
      </section>

      {/* Raw JSON Debug */}
      <section className="space-y-2">
        <h2 className="text-sm font-semibold tracking-[0.16em] text-zinc-600 uppercase">
          Raw JSON (Debug)
        </h2>
        <pre className="overflow-x-auto rounded-lg bg-zinc-950/90 p-4 text-xs text-zinc-100">
          <code>
            {JSON.stringify(
              {
                slug,
                enrichment,
              },
              null,
              2,
            )}
          </code>
        </pre>
      </section>
    </main>
  );
}

