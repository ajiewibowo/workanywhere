import Link from "next/link";
import { listLandingPages } from "@/lib/sandbox/programmatic/landing/loader";
import { getInternalLinksForLanding } from "@/lib/sandbox/programmatic/landing/link-engine";
import { getIndexationDecisionForSlug } from "@/lib/sandbox/programmatic/landing/indexation-engine";
import { fetchLandingContentRow } from "@/lib/programmatic/landing/content-repo";
import { RegenButton } from "./regen-button";

/**
 * Landing Pages Index (Phase 3B)
 * 
 * Debug/QA panel that lists all defined landing pages in the sandbox.
 * Acts as a navigation hub for testing landing page definitions.
 * Now includes Content Engine v1 status.
 */
export default async function SandboxLandingIndexPage() {
  const landings = listLandingPages();
  
  // Get link counts, indexation decisions, and AI content status for each landing (Phase 3C + 3D + Step 4)
  const landingsWithData = await Promise.all(
    landings.map(async (landing) => {
      const links = getInternalLinksForLanding(landing.slug);
      const indexationDecision = await getIndexationDecisionForSlug(landing.slug);
      const aiContentRow = await fetchLandingContentRow(landing.slug);
      return {
        landing,
        linkCount: links?.all.length || 0,
        indexationDecision,
        hasAiContent: !!aiContentRow?.content_json,
      };
    })
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-2">
            <span className="text-sm text-muted-foreground uppercase tracking-wide">
              Sandbox / Programmatic / Landing
            </span>
          </div>
          <div className="flex items-start justify-between mb-4">
            <div>
              <h1 className="text-4xl font-bold mb-2">Landing Pages Index</h1>
              <p className="text-lg text-muted-foreground">
                All defined landing pages in the Phase 3B sandbox. Click any landing
                page to view its configuration and generated content preview.
              </p>
            </div>
            <Link
              href="/sandbox/programmatic/landing/seo-playbook"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium whitespace-nowrap"
            >
              View SEO Playbook →
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="mb-8 p-4 bg-muted rounded-lg">
          <div className="grid grid-cols-4 gap-4 text-sm">
            <div>
              <span className="font-semibold">Total Landings:</span>{" "}
              <span className="text-muted-foreground">{landings.length}</span>
            </div>
            <div>
              <span className="font-semibold">Roles:</span>{" "}
              <span className="text-muted-foreground">
                {landings.filter((l) => l.type === "role").length}
              </span>
            </div>
            <div>
              <span className="font-semibold">Skills:</span>{" "}
              <span className="text-muted-foreground">
                {landings.filter((l) => l.type === "skill").length}
              </span>
            </div>
            <div>
              <span className="font-semibold">Other:</span>{" "}
              <span className="text-muted-foreground">
                {landings.filter(
                  (l) => !["role", "skill"].includes(l.type)
                ).length}
              </span>
            </div>
          </div>
        </div>

        {/* Landing Pages Table */}
        {landings.length === 0 ? (
          <div className="p-8 bg-muted rounded-lg text-center">
            <p className="text-muted-foreground">
              No landing pages defined yet. Add definitions in{" "}
              <code className="text-sm bg-background px-2 py-1 rounded">
                lib/sandbox/programmatic/landing/definitions.ts
              </code>
            </p>
          </div>
        ) : (
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead className="bg-muted">
                  <tr>
                    <th className="border p-3 text-left font-semibold">Slug</th>
                    <th className="border p-3 text-left font-semibold">Title</th>
                    <th className="border p-3 text-left font-semibold">Type</th>
                    <th className="border p-3 text-left font-semibold">
                      Keywords
                    </th>
                    <th className="border p-3 text-left font-semibold">
                      Related Pages
                    </th>
                    <th className="border p-3 text-left font-semibold">
                      AI Mode
                    </th>
                    <th className="border p-3 text-left font-semibold">
                      Content
                    </th>
                    <th className="border p-3 text-left font-semibold">
                      AI Content
                    </th>
                    <th className="border p-3 text-left font-semibold">
                      Links
                    </th>
                    <th className="border p-3 text-left font-semibold">
                      Indexation
                    </th>
                    <th className="border p-3 text-left font-semibold">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {landingsWithData.map(({ landing, linkCount, indexationDecision, hasAiContent }) => {
                    // Determine link status chip
                    let linkStatus = "0 links";
                    let linkStatusClass = "bg-gray-100 text-gray-800";
                    if (linkCount === 0) {
                      linkStatus = "0 links";
                      linkStatusClass = "bg-gray-100 text-gray-800";
                    } else if (linkCount >= 1 && linkCount <= 3) {
                      linkStatus = "1–3 links";
                      linkStatusClass = "bg-yellow-100 text-yellow-800";
                    } else {
                      linkStatus = "4+ links";
                      linkStatusClass = "bg-green-100 text-green-800";
                    }

                    // Determine indexation status display
                    let indexationDisplay = "—";
                    let indexationClass = "bg-gray-100 text-gray-800";
                    if (indexationDecision) {
                      if (indexationDecision.status === "index") {
                        if (indexationDecision.priority === "high") {
                          indexationDisplay = "Index (High)";
                          indexationClass = "bg-green-100 text-green-800";
                        } else if (indexationDecision.priority === "medium") {
                          indexationDisplay = "Index (Medium)";
                          indexationClass = "bg-blue-100 text-blue-800";
                        } else {
                          indexationDisplay = "Index (Low)";
                          indexationClass = "bg-gray-100 text-gray-800";
                        }
                      } else {
                        indexationDisplay = "Noindex (Low)";
                        indexationClass = "bg-red-100 text-red-800";
                      }
                    }

                    return (
                      <tr key={landing.slug} className="hover:bg-muted/50">
                        <td className="border p-3">
                          <code className="text-sm font-mono">{landing.slug}</code>
                        </td>
                        <td className="border p-3">{landing.title}</td>
                        <td className="border p-3">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs uppercase">
                            {landing.type}
                          </span>
                        </td>
                        <td className="border p-3">
                          <span className="text-sm text-muted-foreground">
                            {landing.keywords.length} keywords
                          </span>
                        </td>
                        <td className="border p-3">
                          <span className="text-sm text-muted-foreground">
                            {landing.related.pages?.length || 0} pages
                          </span>
                        </td>
                        <td className="border p-3">
                          <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                            {landing.ai.mode}
                          </span>
                        </td>
                        <td className="border p-3">
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-xs">
                            stub
                          </span>
                        </td>
                        <td className="border p-3">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-1 rounded text-xs ${
                                hasAiContent
                                  ? "bg-green-100 text-green-800"
                                  : "bg-gray-100 text-gray-800"
                              }`}
                            >
                              {hasAiContent ? "ready" : "none"}
                            </span>
                            <RegenButton slug={landing.slug} />
                          </div>
                        </td>
                        <td className="border p-3">
                          <span
                            className={`px-2 py-1 rounded text-xs ${linkStatusClass}`}
                            title={`${linkCount} total internal links`}
                          >
                            {linkStatus}
                          </span>
                        </td>
                        <td className="border p-3">
                          <span
                            className={`px-2 py-1 rounded text-xs ${indexationClass}`}
                            title={
                              indexationDecision
                                ? indexationDecision.reasons.join("; ")
                                : "No indexation decision available"
                            }
                          >
                            {indexationDisplay}
                          </span>
                        </td>
                        <td className="border p-3">
                          <Link
                            href={`/sandbox/programmatic/landing/${landing.slug}`}
                            className="text-blue-600 hover:underline font-medium"
                          >
                            View →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="mt-8 pt-8 border-t">
          <div className="text-sm text-muted-foreground">
            <p className="mb-2">
              <strong>Phase 3E Status:</strong> Content Engine v1 + Link Engine v1 + Indexation Engine v1 + SEO Integration Playbook implemented.
              Stub content generation active. Semantic internal linking active. SEO indexation preview active. SEO playbook available. No database writes, sandbox-only.
            </p>
            <p className="mb-2">
              Next phases will add: AI content integration (3B+), dynamic job fetching,
              enhanced semantic linking (3C+), and live robots/meta integration in production routes.
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Bulk AI endpoint (sandbox):{" "}
              <code className="text-xs bg-background px-2 py-1 rounded">
                /sandbox/programmatic/landing/api/bulk-generate?strategy=fill-missing&amp;limit=3
              </code>{" "}
              — protected by PROGRAMMATIC_LANDING_BULK_SECRET.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

