import Link from "next/link";
import { listLandingPages } from "@/lib/sandbox/programmatic/landing/loader";
import { getOrGenerateLandingContent } from "@/lib/programmatic/landing/content-service";
import { fetchLandingContentRow } from "@/lib/programmatic/landing/content-repo";

// Force dynamic rendering to avoid build-time database calls
export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function TestLandingContentPage({ params }: PageProps) {
  const { slug } = await params;

  // Ambil semua landing definitions (pakai pattern yang sama dengan index page)
  const all = listLandingPages();

  console.log("[TEST-CONTENT] slug =", slug, "landing count =", all.length);

  const def = all.find((item) => item.slug === slug);

  if (!def) {
    return (
      <div className="max-w-3xl mx-auto py-8 space-y-4">
        <h1 className="text-2xl font-bold">Test Landing Content – Not Found</h1>
        <p className="text-sm text-muted-foreground">
          No landing definition found for slug: <code>{slug}</code>
        </p>
        <p className="text-xs text-muted-foreground">
          Available slugs:{" "}
          <code>{all.map((item) => item.slug).join(", ") || "none"}</code>
        </p>
        <Link
          href="/sandbox/programmatic/landing"
          className="text-sm underline"
        >
          ← Back to Landing Pages Index
        </Link>
      </div>
    );
  }

  const content = await getOrGenerateLandingContent(def, {
    mode: "generate-if-missing",
    reason: "initial",
  });

  const row = await fetchLandingContentRow(slug);

  return (
    <div className="max-w-5xl mx-auto py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            Test Landing Content – {def.title}
          </h1>
          <p className="text-sm text-muted-foreground">
            Slug: <code>{slug}</code>
          </p>
        </div>
        <Link
          href="/sandbox/programmatic/landing"
          className="text-sm underline"
        >
          ← Back to Landing Pages Index
        </Link>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="border rounded-md p-4 space-y-2">
          <h2 className="font-semibold">DB Row Summary</h2>
          {row ? (
            <ul className="text-sm space-y-1">
              <li><span className="font-medium">Source:</span> <code>{row.source}</code></li>
              <li><span className="font-medium">Model:</span> <code>{row.model || "n/a"}</code></li>
              <li><span className="font-medium">Tokens:</span> <code>{row.tokens_input ?? "n/a"} / {row.tokens_output ?? "n/a"}</code></li>
              <li><span className="font-medium">Tier:</span> <code>{row.tier}</code></li>
              <li><span className="font-medium">Quality Score:</span> <code>{row.quality_score}</code></li>
              <li><span className="font-medium">Word Count:</span> <code>{row.word_count}</code></li>
              <li><span className="font-medium">Status:</span> <code>{row.status}</code></li>
              <li><span className="font-medium">Created At:</span> <code>{row.created_at}</code></li>
              <li><span className="font-medium">Updated At:</span> <code>{row.updated_at}</code></li>
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">
              No row found in <code>programmatic_landing_content</code> for this slug.
            </p>
          )}
        </div>

        <div className="border rounded-md p-4 space-y-2">
          <h2 className="font-semibold">Runtime Content Info</h2>
          <ul className="text-sm space-y-1">
            <li><span className="font-medium">Mode:</span> <code>generate-if-missing</code></li>
            <li><span className="font-medium">Source:</span> <code>{content.source || "n/a"}</code></li>
            <li><span className="font-medium">Model:</span> <code>{row?.model || "stub"}</code></li>
            <li><span className="font-medium">Intro length:</span> <code>{content.intro.length}</code></li>
            <li><span className="font-medium">Sections:</span> <code>{content.sections.length}</code></li>
            <li><span className="font-medium">FAQs:</span> <code>{content.faqs.length}</code></li>
            <li><span className="font-medium">Tier:</span> <code>{content.tier}</code></li>
            <li><span className="font-medium">Quality Score:</span> <code>{content.qualityScore}</code></li>
          </ul>
        </div>
      </div>

      <div className="border rounded-md p-4">
        <h2 className="font-semibold mb-2">DB Row (raw)</h2>
        <pre className="text-xs overflow-x-auto">
          {JSON.stringify(row, null, 2)}
        </pre>
      </div>

      <div className="border rounded-md p-4">
        <h2 className="font-semibold mb-2">LandingContent (runtime)</h2>
        <pre className="text-xs overflow-x-auto">
          {JSON.stringify(content, null, 2)}
        </pre>
      </div>
    </div>
  );
}
