import Link from "next/link";
import { listIndexationDecisions } from "@/lib/sandbox/programmatic/landing/indexation-engine";
import { getLandingBySlug } from "@/lib/sandbox/programmatic/landing/loader";
import {
  resolveSeoEnvMode,
  buildSeoSuggestionForDecision,
  mapDecisionToRobots,
} from "@/lib/sandbox/programmatic/landing/seo-engine";
import type { SeoEnvMode } from "@/lib/sandbox/programmatic/landing/seo-types";

/**
 * SEO Integration Playbook (Phase 3E - Sandbox)
 * 
 * Preview-only page that shows recommended robots/meta configurations
 * based on indexation decisions. This is a playbook + simulator, not
 * actual live integration.
 */
export default async function SeoPlaybookPage() {
  // Simulate reading env mode (safe in sandbox)
  const envMode = resolveSeoEnvMode(
    process.env.PROGRAMMATIC_LANDING_INDEXATION_MODE ?? "preview"
  );

  // Get all indexation decisions
  const decisions = await listIndexationDecisions();

  // Build suggestions for all three modes for comparison
  const suggestionsByMode: Record<SeoEnvMode, typeof decisions> = {
    off: decisions,
    preview: decisions,
    live: decisions,
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-2">
            <span className="text-sm text-muted-foreground uppercase tracking-wide">
              Sandbox / Programmatic / Landing / SEO Playbook
            </span>
          </div>
          <h1 className="text-4xl font-bold mb-4">SEO Integration Playbook</h1>
          <p className="text-lg text-muted-foreground mb-4">
            Phase 3E Sandbox – Preview-only recommendations for robots/meta
            configurations based on indexation decisions. This page does NOT
            modify any production routes or layouts.
          </p>
          <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
            <strong>Note:</strong> This is a playbook + simulator. All code
            snippets are for reference only. No real robots/meta changes are
            made to production pages.
          </div>
        </div>

        {/* Current Environment Mode */}
        <div className="mb-8 p-4 bg-muted rounded-lg">
          <div className="flex items-center gap-4">
            <div>
              <span className="text-sm font-semibold">Current Env Mode:</span>{" "}
              <span
                className={`px-3 py-1 rounded text-sm font-medium uppercase ${
                  envMode === "live"
                    ? "bg-green-100 text-green-800"
                    : envMode === "preview"
                      ? "bg-yellow-100 text-yellow-800"
                      : "bg-red-100 text-red-800"
                }`}
              >
                {envMode}
              </span>
            </div>
            <div className="text-sm text-muted-foreground">
              (Simulated from{" "}
              <code className="bg-background px-1 rounded">
                PROGRAMMATIC_LANDING_INDEXATION_MODE
              </code>
              )
            </div>
          </div>
        </div>

        {/* Landing Pages with SEO Recommendations */}
        {decisions.length === 0 ? (
          <div className="p-8 bg-muted rounded-lg text-center">
            <p className="text-muted-foreground">
              No landing pages found. Add definitions in{" "}
              <code className="text-sm bg-background px-2 py-1 rounded">
                lib/sandbox/programmatic/landing/definitions.ts
              </code>
            </p>
          </div>
        ) : (
          <div className="space-y-8">
            {decisions.map((decision) => {
              const landing = getLandingBySlug(decision.slug);
              const suggestionOff = buildSeoSuggestionForDecision(
                decision,
                "off"
              );
              const suggestionPreview = buildSeoSuggestionForDecision(
                decision,
                "preview"
              );
              const suggestionLive = buildSeoSuggestionForDecision(
                decision,
                "live"
              );

              return (
                <div
                  key={decision.slug}
                  className="border rounded-lg p-6 bg-card"
                >
                  {/* Landing Header */}
                  <div className="mb-6">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <h2 className="text-2xl font-bold mb-1">
                          {landing?.title ?? decision.slug}
                        </h2>
                        <code className="text-sm text-muted-foreground">
                          {decision.slug}
                        </code>
                      </div>
                      <Link
                        href={`/sandbox/programmatic/landing/${decision.slug}`}
                        className="text-blue-600 hover:underline text-sm"
                      >
                        View Landing →
                      </Link>
                    </div>
                  </div>

                  {/* Indexation Decision Summary */}
                  <div className="mb-6 p-4 bg-muted rounded-lg">
                    <h3 className="text-sm font-semibold mb-3">
                      Indexation Decision
                    </h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                      <div>
                        <span className="font-semibold">Status:</span>{" "}
                        {decision.status === "index" ? (
                          <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs uppercase">
                            INDEX
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs uppercase">
                            NOINDEX
                          </span>
                        )}
                      </div>
                      <div>
                        <span className="font-semibold">Priority:</span>{" "}
                        <span
                          className={`px-2 py-1 rounded text-xs ${
                            decision.priority === "high"
                              ? "bg-green-100 text-green-800"
                              : decision.priority === "medium"
                                ? "bg-blue-100 text-blue-800"
                                : "bg-gray-100 text-gray-800"
                          }`}
                        >
                          {decision.priority}
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold">Quality:</span>{" "}
                        <span className="text-muted-foreground">
                          {decision.qualityScore}/100
                        </span>
                      </div>
                      <div>
                        <span className="font-semibold">Links:</span>{" "}
                        <span className="text-muted-foreground">
                          {decision.linkCount}
                        </span>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t">
                      <div className="text-xs text-muted-foreground">
                        <strong>Reasons:</strong> {decision.reasons.join("; ")}
                      </div>
                    </div>
                  </div>

                  {/* Robots Config by Mode */}
                  <div className="mb-6">
                    <h3 className="text-lg font-semibold mb-4">
                      Recommended Robots Config by Mode
                    </h3>
                    <div className="grid md:grid-cols-3 gap-4">
                      {/* OFF Mode */}
                      <div className="p-4 border rounded-lg bg-red-50/50">
                        <div className="mb-2">
                          <span className="text-xs font-semibold uppercase text-red-800">
                            OFF Mode
                          </span>
                        </div>
                        <div className="space-y-1 text-sm font-mono">
                          <div>
                            index:{" "}
                            <span className="text-red-600">
                              {suggestionOff.robots.index.toString()}
                            </span>
                          </div>
                          <div>
                            follow:{" "}
                            <span className="text-red-600">
                              {suggestionOff.robots.follow.toString()}
                            </span>
                          </div>
                          <div>
                            noarchive:{" "}
                            <span className="text-red-600">
                              {suggestionOff.robots.noarchive?.toString() ?? "undefined"}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">
                          {suggestionOff.note}
                        </div>
                      </div>

                      {/* PREVIEW Mode */}
                      <div className="p-4 border rounded-lg bg-yellow-50/50">
                        <div className="mb-2">
                          <span className="text-xs font-semibold uppercase text-yellow-800">
                            PREVIEW Mode
                          </span>
                        </div>
                        <div className="space-y-1 text-sm font-mono">
                          <div>
                            index:{" "}
                            <span className="text-red-600">
                              {suggestionPreview.robots.index.toString()}
                            </span>
                          </div>
                          <div>
                            follow:{" "}
                            <span className="text-green-600">
                              {suggestionPreview.robots.follow.toString()}
                            </span>
                          </div>
                          <div>
                            noarchive:{" "}
                            <span className="text-red-600">
                              {suggestionPreview.robots.noarchive?.toString() ?? "undefined"}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">
                          {suggestionPreview.note}
                        </div>
                      </div>

                      {/* LIVE Mode */}
                      <div className="p-4 border rounded-lg bg-green-50/50">
                        <div className="mb-2">
                          <span className="text-xs font-semibold uppercase text-green-800">
                            LIVE Mode
                          </span>
                        </div>
                        <div className="space-y-1 text-sm font-mono">
                          <div>
                            index:{" "}
                            <span
                              className={
                                suggestionLive.robots.index
                                  ? "text-green-600"
                                  : "text-red-600"
                              }
                            >
                              {suggestionLive.robots.index.toString()}
                            </span>
                          </div>
                          <div>
                            follow:{" "}
                            <span className="text-green-600">
                              {suggestionLive.robots.follow.toString()}
                            </span>
                          </div>
                          <div>
                            noarchive:{" "}
                            <span className="text-muted-foreground">
                              {suggestionLive.robots.noarchive?.toString() ?? "undefined"}
                            </span>
                          </div>
                        </div>
                        <div className="mt-2 text-xs text-muted-foreground">
                          {suggestionLive.note}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Canonical Path */}
                  <div className="mb-6 p-3 bg-muted rounded-lg">
                    <div className="text-sm">
                      <span className="font-semibold">Canonical Path:</span>{" "}
                      <code className="text-muted-foreground">
                        {suggestionLive.canonicalPath}
                      </code>
                    </div>
                    <div className="text-sm mt-1">
                      <span className="font-semibold">Sitemap Segment:</span>{" "}
                      <code className="text-muted-foreground">
                        {suggestionLive.sitemapSegment}
                      </code>
                    </div>
                  </div>

                  {/* Code Snippet */}
                  <details className="mt-6">
                    <summary className="cursor-pointer font-semibold mb-3 text-sm">
                      📋 Copy-Paste Code Snippet (for future production integration)
                    </summary>
                    <div className="mt-3 p-4 bg-muted rounded-lg">
                      <pre className="text-xs overflow-x-auto font-mono">
                        <code>{`// Suggested usage in app/landing/[slug]/page.tsx
import { Metadata } from "next";
import { getIndexationDecisionForSlug } from "@/lib/sandbox/programmatic/landing/indexation-engine";
import { resolveSeoEnvMode, mapDecisionToRobots } from "@/lib/sandbox/programmatic/landing/seo-engine";
import { getLandingBySlug } from "@/lib/sandbox/programmatic/landing/loader";

export async function generateMetadata({ 
  params 
}: { 
  params: Promise<{ slug: string }> 
}): Promise<Metadata> {
  const { slug } = await params;
  const decision = await getIndexationDecisionForSlug(slug);
  const mode = resolveSeoEnvMode(
    process.env.PROGRAMMATIC_LANDING_INDEXATION_MODE
  );

  const landing = getLandingBySlug(slug);

  const robots = decision
    ? mapDecisionToRobots(decision, mode)
    : { index: false, follow: true };

  return {
    title: landing?.title ?? \`Landing: \${slug}\`,
    description: landing?.description ?? "",
    robots,
    alternates: {
      canonical: \`/landing/\${slug}\`,
    },
  };
}`}</code>
                      </pre>
                      <div className="mt-3 text-xs text-muted-foreground">
                        <strong>⚠️ Important:</strong> This snippet is for
                        reference only. Do NOT create{" "}
                        <code>app/landing/[slug]/page.tsx</code> in Phase 3E.
                        This will be wired manually by Ajie in a later phase.
                      </div>
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 pt-8 border-t">
          <div className="flex items-center justify-between">
            <Link
              href="/sandbox/programmatic/landing"
              className="text-blue-600 hover:underline"
            >
              ← Back to Landing Pages Index
            </Link>
            <div className="text-sm text-muted-foreground">
              <strong>Phase 3E Status:</strong> SEO Integration Playbook
              implemented. Sandbox-only preview. No production changes.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

