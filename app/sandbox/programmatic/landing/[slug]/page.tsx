import Link from "next/link";
import { notFound } from "next/navigation";
import { getLandingBySlug } from "@/lib/sandbox/programmatic/landing/loader";
import { generateLandingContent } from "@/lib/sandbox/programmatic/landing/content-engine";
import { getOrGenerateLandingContent } from "@/lib/programmatic/landing/content-service";
import type { LandingContent } from "@/lib/programmatic/landing/content-types";
import { getInternalLinksForLanding } from "@/lib/sandbox/programmatic/landing/link-engine";
import { getIndexationDecisionForSlug } from "@/lib/sandbox/programmatic/landing/indexation-engine";
import { fetchLandingContentRow } from "@/lib/programmatic/landing/content-repo";
import { AdminActions } from "./admin-actions";

// Force dynamic rendering to avoid build-time database calls
export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

/**
 * Sandbox Landing Page (Phase 3B)
 * 
 * Displays a landing page based on the landing definition.
 * Now includes Content Engine v1 integration for generated content preview.
 */
export default async function SandboxLandingPage({ params }: PageProps) {
  const { slug } = await params;
  const landing = getLandingBySlug(slug);

  if (!landing) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-2xl font-bold mb-4">Landing Not Found</h1>
          <p className="text-muted-foreground mb-4">
            The landing page &quot;{slug}&quot; is not defined in the sandbox.
          </p>
          <Link
            href="/sandbox/programmatic/landing"
            className="text-blue-600 hover:underline"
          >
            ← Back to Landing Pages Index
          </Link>
        </div>
      </div>
    );
  }

  // Generate content using Content Engine v1 (for Content Preview section)
  const content = await generateLandingContent(landing, {
    preferStub: true, // Phase 3B: use stub content
  });

  // Get AI content using Content Engine v2 (read-only mode)
  const aiContent = await getOrGenerateLandingContent(landing, {
    mode: "read-only",
  });

  // Fetch DB row for model/token info
  const aiContentRow = await fetchLandingContentRow(slug);

  // Get internal links using Link Engine v1 (Phase 3C)
  const links = getInternalLinksForLanding(slug);

  // Get indexation decision using Indexation Engine v1 (Phase 3D)
  const indexationDecision = await getIndexationDecisionForSlug(slug);

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="mb-2">
            <span className="text-sm text-muted-foreground uppercase tracking-wide">
              Sandbox / Programmatic / Landing
            </span>
          </div>
          <h1 className="text-4xl font-bold mb-4">{landing.title}</h1>
          <p className="text-lg text-muted-foreground">{landing.description}</p>
        </div>

        {/* Metadata */}
        <div className="mb-8 p-4 bg-muted rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="font-semibold">Type:</span>{" "}
              <span className="text-muted-foreground">{landing.type}</span>
            </div>
            <div>
              <span className="font-semibold">Slug:</span>{" "}
              <span className="text-muted-foreground">{landing.slug}</span>
            </div>
            <div>
              <span className="font-semibold">AI Mode:</span>{" "}
              <span className="text-muted-foreground">{landing.ai.mode}</span>
            </div>
          </div>
        </div>

        {/* Keywords */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Keywords</h2>
          <div className="flex flex-wrap gap-2">
            {landing.keywords.map((keyword) => (
              <span
                key={keyword}
                className="px-3 py-1 bg-muted rounded-full text-sm"
              >
                {keyword}
              </span>
            ))}
          </div>
        </section>

        {/* Filters */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Filters</h2>
          <div className="space-y-4">
            {landing.filters.roles && landing.filters.roles.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Roles:</h3>
                <ul className="list-disc list-inside text-muted-foreground">
                  {landing.filters.roles.map((role) => (
                    <li key={role}>{role}</li>
                  ))}
                </ul>
              </div>
            )}
            {landing.filters.skills && landing.filters.skills.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Skills:</h3>
                <ul className="list-disc list-inside text-muted-foreground">
                  {landing.filters.skills.map((skill) => (
                    <li key={skill}>{skill}</li>
                  ))}
                </ul>
              </div>
            )}
            {landing.filters.levels && landing.filters.levels.length > 0 && (
              <div>
                <h3 className="font-semibold mb-2">Levels:</h3>
                <ul className="list-disc list-inside text-muted-foreground">
                  {landing.filters.levels.map((level) => (
                    <li key={level}>{level}</li>
                  ))}
                </ul>
              </div>
            )}
            {landing.filters.locations &&
              landing.filters.locations.length > 0 && (
                <div>
                  <h3 className="font-semibold mb-2">Locations:</h3>
                  <ul className="list-disc list-inside text-muted-foreground">
                    {landing.filters.locations.map((location) => (
                      <li key={location}>{location}</li>
                    ))}
                  </ul>
                </div>
              )}
          </div>
        </section>

        {/* Related Pages */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Related Pages</h2>
          {landing.related.pages && landing.related.pages.length > 0 ? (
            <ul className="space-y-2">
              {landing.related.pages.map((pageSlug) => (
                <li key={pageSlug}>
                  <Link
                    href={`/sandbox/programmatic/landing/${pageSlug}`}
                    className="text-blue-600 hover:underline"
                  >
                    {pageSlug}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground">No related pages defined.</p>
          )}
        </section>

        {/* Related Roles */}
        {landing.related.roles && landing.related.roles.length > 0 && (
          <section className="mb-8">
            <h2 className="text-2xl font-semibold mb-4">Related Roles</h2>
            <ul className="list-disc list-inside text-muted-foreground">
              {landing.related.roles.map((role) => (
                <li key={role}>{role}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Content Preview (Phase 3B) */}
        <section className="mb-8 pt-8 border-t">
          <div className="mb-4">
            <h2 className="text-2xl font-semibold mb-2">Content Preview</h2>
            <p className="text-sm text-muted-foreground">
              Generated content from Content Engine v1 (Phase 3B)
            </p>
          </div>

          {/* Status Bar */}
          <div className="mb-6 p-3 bg-muted rounded-lg flex flex-wrap items-center gap-4 text-sm">
            <div>
              <span className="font-semibold">Tier:</span>{" "}
              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs uppercase">
                {content.tier}
              </span>
            </div>
            <div>
              <span className="font-semibold">Quality Score:</span>{" "}
              <span className="text-muted-foreground">{content.qualityScore}/100</span>
            </div>
            <div>
              <span className="font-semibold">Source:</span>{" "}
              <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                {content.source}
              </span>
            </div>
            <div>
              <span className="font-semibold">Mode:</span>{" "}
              <span className="text-muted-foreground">{content.mode}</span>
            </div>
          </div>

          {/* Intro */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">Introduction</h3>
            <p className="text-muted-foreground leading-relaxed">{content.intro}</p>
          </div>

          {/* Sections */}
          {content.sections.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4">Sections</h3>
              <div className="space-y-6">
                {content.sections.map((section) => (
                  <div key={section.id} className="border-l-2 border-blue-200 pl-4">
                    <h4 className="font-semibold mb-2">{section.title}</h4>
                    <p className="text-muted-foreground leading-relaxed">{section.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* FAQs */}
          {content.faqs.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-4">Frequently Asked Questions</h3>
              <div className="space-y-4">
                {content.faqs.map((faq, index) => (
                  <div key={index} className="p-4 bg-muted rounded-lg">
                    <div className="font-semibold mb-2 text-sm text-blue-600">
                      Q: {faq.question}
                    </div>
                    <div className="text-muted-foreground text-sm">
                      A: {faq.answer}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Content Metadata (Collapsible) */}
          <details className="mt-6 p-4 bg-muted rounded-lg text-sm">
            <summary className="cursor-pointer font-semibold mb-2">
              Content Metadata
            </summary>
            <div className="mt-2 space-y-1 font-mono text-xs text-muted-foreground">
              <div>Hash: {content.hash.substring(0, 16)}...</div>
              <div>Generated At: {new Date(content.generatedAt).toLocaleString()}</div>
            </div>
          </details>
        </section>

        {/* AI Content (Runtime) - Step 4 */}
        <section className="mb-8 pt-8 border-t">
          <div className="mb-4">
            <h2 className="text-2xl font-semibold mb-2">AI Content (Runtime)</h2>
            <p className="text-sm text-muted-foreground">
              AI Content Engine v2 content loaded from DB (read-only mode)
            </p>
          </div>

          {/* Status Bar */}
          <div className="mb-6 p-3 bg-muted rounded-lg flex flex-wrap items-center gap-4 text-sm">
            <div>
              <span className="font-semibold">Tier:</span>{" "}
              <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs uppercase">
                {aiContent.tier}
              </span>
            </div>
            <div>
              <span className="font-semibold">Quality Score:</span>{" "}
              <span className="text-muted-foreground">{aiContent.qualityScore}/100</span>
            </div>
            <div>
              <span className="font-semibold">Source:</span>{" "}
              <span className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                {aiContent.source}
              </span>
            </div>
            <div>
              <span className="font-semibold">Model:</span>{" "}
              <span className="text-muted-foreground">{aiContentRow?.model || "stub"}</span>
            </div>
            <div>
              <span className="font-semibold">Sections:</span>{" "}
              <span className="text-muted-foreground">{aiContent.sections.length}</span>
            </div>
            <div>
              <span className="font-semibold">FAQs:</span>{" "}
              <span className="text-muted-foreground">{aiContent.faqs.length}</span>
            </div>
          </div>

          {/* Intro Preview */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-2">Introduction</h3>
            <p className="text-muted-foreground leading-relaxed">
              {aiContent.intro.length > 300
                ? `${aiContent.intro.substring(0, 300)}...`
                : aiContent.intro}
            </p>
          </div>

          {/* Debug Button */}
          <div className="mt-6">
            <Link
              href={`/sandbox/programmatic/landing/test-content/${slug}`}
              className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              Open Content Debug →
            </Link>
          </div>
        </section>

        {/* Admin Actions - Step 5 */}
        <AdminActions slug={slug} />

        {/* Indexation Preview (Phase 3D) */}
        {indexationDecision && (
          <section className="mb-8 pt-8 border-t">
            <div className="mb-4">
              <h2 className="text-2xl font-semibold mb-2">Indexation Preview</h2>
              <p className="text-sm text-muted-foreground">
                SEO indexation decision from Indexation Engine v1 (Phase 3D)
              </p>
            </div>

            {/* Status Bar */}
            <div className="mb-6 p-4 bg-muted rounded-lg">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4">
                {/* Index Status */}
                <div>
                  <div className="text-sm font-semibold mb-2">Index Status</div>
                  {indexationDecision.status === "index" ? (
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm font-medium uppercase">
                      INDEX
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-red-100 text-red-800 rounded text-sm font-medium uppercase">
                      NOINDEX
                    </span>
                  )}
                </div>

                {/* Priority */}
                <div>
                  <div className="text-sm font-semibold mb-2">Priority</div>
                  {indexationDecision.priority === "high" ? (
                    <span className="px-3 py-1 bg-green-100 text-green-800 rounded text-sm font-medium">
                      High
                    </span>
                  ) : indexationDecision.priority === "medium" ? (
                    <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded text-sm font-medium">
                      Medium
                    </span>
                  ) : (
                    <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded text-sm font-medium">
                      Low
                    </span>
                  )}
                </div>

                {/* Quality Score */}
                <div>
                  <div className="text-sm font-semibold mb-2">Quality Score</div>
                  <span className="text-muted-foreground font-medium">
                    {indexationDecision.qualityScore}/100
                  </span>
                </div>

                {/* Link Count */}
                <div>
                  <div className="text-sm font-semibold mb-2">Link Count</div>
                  <span className="text-muted-foreground font-medium">
                    {indexationDecision.linkCount}
                  </span>
                </div>
              </div>

              {/* Reasons */}
              <div className="mt-4 pt-4 border-t">
                <div className="text-sm font-semibold mb-2">Decision Reasons</div>
                <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                  {indexationDecision.reasons.map((reason, index) => (
                    <li key={index}>{reason}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Sandbox Note */}
            <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg text-sm text-yellow-800">
              <strong>Note:</strong> This is a sandbox-only simulation. No real robots/meta changes are made to production pages.
            </div>
          </section>
        )}

        {/* Internal Links Preview (Phase 3C) */}
        {links && (
          <section className="mb-8 pt-8 border-t">
            <div className="mb-4">
              <h2 className="text-2xl font-semibold mb-2">Internal Links Preview</h2>
              <p className="text-sm text-muted-foreground">
                Semantic internal link suggestions from Link Engine v1 (Phase 3C)
              </p>
            </div>

            {/* Summary */}
            <div className="mb-6 p-3 bg-muted rounded-lg flex flex-wrap items-center gap-4 text-sm">
              <div>
                <span className="font-semibold">Total Links:</span>{" "}
                <span className="text-muted-foreground">{links.all.length}</span>
              </div>
              <div>
                <span className="font-semibold">Parents:</span>{" "}
                <span className="text-muted-foreground">{links.parents.length}</span>
              </div>
              <div>
                <span className="font-semibold">Children:</span>{" "}
                <span className="text-muted-foreground">{links.children.length}</span>
              </div>
              <div>
                <span className="font-semibold">Siblings:</span>{" "}
                <span className="text-muted-foreground">{links.siblings.length}</span>
              </div>
              <div>
                <span className="font-semibold">Related:</span>{" "}
                <span className="text-muted-foreground">{links.related.length}</span>
              </div>
              <div>
                <span className="font-semibold">Roles:</span>{" "}
                <span className="text-muted-foreground">{links.roles.length}</span>
              </div>
            </div>

            {/* Parents */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Parents</h3>
              {links.parents.length > 0 ? (
                <div className="space-y-2">
                  {links.parents.map((target) => (
                    <div
                      key={`${target.slug}-${target.kind}`}
                      className="p-3 bg-muted rounded-lg border-l-2 border-blue-500"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <Link
                            href={`/sandbox/programmatic/landing/${target.slug}`}
                            className="text-blue-600 hover:underline font-medium"
                          >
                            {target.title || target.slug}
                          </Link>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-blue-100 text-blue-800 rounded text-xs uppercase">
                              {target.kind}
                            </span>
                            {target.reason && (
                              <span className="text-xs text-muted-foreground">
                                {target.reason}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No parent links defined yet
                </p>
              )}
            </div>

            {/* Children */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Children</h3>
              {links.children.length > 0 ? (
                <div className="space-y-2">
                  {links.children.map((target) => (
                    <div
                      key={`${target.slug}-${target.kind}`}
                      className="p-3 bg-muted rounded-lg border-l-2 border-green-500"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <Link
                            href={`/sandbox/programmatic/landing/${target.slug}`}
                            className="text-blue-600 hover:underline font-medium"
                          >
                            {target.title || target.slug}
                          </Link>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-green-100 text-green-800 rounded text-xs uppercase">
                              {target.kind}
                            </span>
                            {target.reason && (
                              <span className="text-xs text-muted-foreground">
                                {target.reason}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No child links defined yet
                </p>
              )}
            </div>

            {/* Siblings */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Siblings</h3>
              {links.siblings.length > 0 ? (
                <div className="space-y-2">
                  {links.siblings.map((target) => (
                    <div
                      key={`${target.slug}-${target.kind}`}
                      className="p-3 bg-muted rounded-lg border-l-2 border-purple-500"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <Link
                            href={`/sandbox/programmatic/landing/${target.slug}`}
                            className="text-blue-600 hover:underline font-medium"
                          >
                            {target.title || target.slug}
                          </Link>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-purple-100 text-purple-800 rounded text-xs uppercase">
                              {target.kind}
                            </span>
                            {target.reason && (
                              <span className="text-xs text-muted-foreground">
                                {target.reason}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No sibling links defined yet
                </p>
              )}
            </div>

            {/* Related Pages */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Related Pages</h3>
              {links.related.length > 0 ? (
                <div className="space-y-2">
                  {links.related.map((target) => (
                    <div
                      key={`${target.slug}-${target.kind}`}
                      className="p-3 bg-muted rounded-lg border-l-2 border-orange-500"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <Link
                            href={`/sandbox/programmatic/landing/${target.slug}`}
                            className="text-blue-600 hover:underline font-medium"
                          >
                            {target.title || target.slug}
                          </Link>
                          <div className="mt-1 flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-orange-100 text-orange-800 rounded text-xs uppercase">
                              {target.kind}
                            </span>
                            {target.reason && (
                              <span className="text-xs text-muted-foreground">
                                {target.reason}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No related page links defined yet
                </p>
              )}
            </div>

            {/* Related Roles */}
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Related Roles</h3>
              {links.roles.length > 0 ? (
                <div className="space-y-2">
                  {links.roles.map((target) => (
                    <div
                      key={`${target.slug}-${target.kind}`}
                      className="p-3 bg-muted rounded-lg border-l-2 border-gray-500"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          {target.title ? (
                            <Link
                              href={`/sandbox/programmatic/landing/${target.slug}`}
                              className="text-blue-600 hover:underline font-medium"
                            >
                              {target.title}
                            </Link>
                          ) : (
                            <span className="font-medium">{target.slug}</span>
                          )}
                          <div className="mt-1 flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-gray-100 text-gray-800 rounded text-xs uppercase">
                              {target.kind}
                            </span>
                            {target.reason && (
                              <span className="text-xs text-muted-foreground">
                                {target.reason}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground italic">
                  No related role links defined yet
                </p>
              )}
            </div>
          </section>
        )}

        {/* Jobs Preview Placeholder */}
        <section className="mb-8">
          <h2 className="text-2xl font-semibold mb-4">Jobs Preview</h2>
          <div className="p-6 bg-muted rounded-lg border-2 border-dashed">
            <p className="text-muted-foreground text-center">
              Jobs preview will go here in later phases (3B+).
              <br />
              <span className="text-sm">
                This section will display relevant jobs based on the filters
                defined above.
              </span>
            </p>
          </div>
        </section>

        {/* Navigation */}
        <div className="pt-8 border-t">
          <Link
            href="/sandbox/programmatic/landing"
            className="text-blue-600 hover:underline"
          >
            ← Back to Landing Pages Index
          </Link>
        </div>
      </div>
    </div>
  );
}

