import type { ProgrammaticPageConfig } from "../types";
import { slugify } from "../helpers/stringHelpers";
import {
  getTitleLengthStatus,
  getDescriptionLengthStatus,
} from "../helpers/seoPreview";

interface ProgrammaticRoleDevLayoutProps {
  config: ProgrammaticPageConfig;
}

export function ProgrammaticRoleDevLayout({
  config,
}: ProgrammaticRoleDevLayoutProps) {
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-4">{config.h1}</h1>
        <p className="text-lg text-gray-300 mb-8">{config.intro}</p>

        <h2 className="text-2xl font-semibold mb-4">Meta Preview</h2>
        <div className="bg-gray-900 text-gray-100 border border-gray-700 rounded-lg p-4 mb-4 space-y-2">
          <div>
            <strong>Title:</strong> {config.title}
          </div>
          <div>
            <strong>Description:</strong> {config.description}
          </div>
          {config.keywords && config.keywords.length > 0 && (
            <div>
              <strong>Keywords:</strong> {config.keywords.join(", ")}
            </div>
          )}
        </div>

        <h2 className="text-2xl font-semibold mt-8 mb-4">Full Config (JSON)</h2>
        <pre className="bg-gray-950 text-green-400 p-4 rounded-lg overflow-x-auto text-xs md:text-sm font-mono">
          {JSON.stringify(config, null, 2)}
        </pre>

        <h2 className="text-2xl font-semibold mt-8 mb-4">SEO / URL Preview</h2>
        <div className="bg-gray-900 text-gray-100 border border-gray-700 rounded-lg p-4 space-y-1">
          <div>
            <strong>Slug:</strong> {config.slug ?? "(auto from role)"}
          </div>
          <div>
            <strong>Planned path:</strong> {config.path ?? "—"}
          </div>
          <div>
            <strong>Canonical URL:</strong> {config.canonicalUrl ?? "—"}
          </div>
        </div>

        <h2 className="text-2xl font-semibold mt-8 mb-4">
          Structured Data (JSON-LD Preview)
        </h2>
        <div className="bg-gray-950 text-green-400 p-4 rounded-lg overflow-x-auto text-xs md:text-sm font-mono">
          {config.structuredData
            ? JSON.stringify(config.structuredData, null, 2)
            : "// no structured data generated yet"}
        </div>

        {config.stats && (
          <>
            <h2 className="text-2xl font-semibold mt-8 mb-4">
              Mock Metrics Preview
            </h2>
            <div className="bg-gray-900 text-gray-100 border border-gray-700 rounded-lg p-4 space-y-1 text-sm">
              {config.stats.estimatedJobRange && (
                <div>
                  <strong>Estimated jobs (range):</strong>{" "}
                  {config.stats.estimatedJobRange}
                </div>
              )}
              {typeof config.stats.estimatedJobCount === "number" && (
                <div>
                  <strong>Estimated jobs (center):</strong>{" "}
                  {config.stats.estimatedJobCount}
                </div>
              )}
              {config.stats.typicalSalaryRange && (
                <div>
                  <strong>Typical salary range:</strong>{" "}
                  {config.stats.typicalSalaryRange}
                </div>
              )}
              {config.stats.exampleCompanies && config.stats.exampleCompanies.length > 0 && (
                <div>
                  <strong>Example companies:</strong>{" "}
                  {config.stats.exampleCompanies.join(", ")}
                </div>
              )}
            </div>
          </>
        )}

        <h2 className="text-2xl font-semibold mt-8 mb-4">
          Google SERP Snippet Preview
        </h2>
        <div className="bg-white border border-gray-300 rounded-lg p-4 mb-4">
          <div className="space-y-1">
            <div className="text-blue-600 text-xl leading-tight hover:underline cursor-pointer">
              {config.title || "N/A"}
            </div>
            <div className="text-green-700 text-sm">
              {config.canonicalUrl || config.path || "N/A"}
            </div>
            <div className="text-gray-600 text-sm leading-relaxed">
              {config.description || "N/A"}
            </div>
          </div>
          <div className="mt-3 pt-3 border-t border-gray-200 text-xs text-gray-500 space-y-1">
            <div>
              <strong>Title:</strong> {getTitleLengthStatus(config.title).length}{" "}
              chars ({getTitleLengthStatus(config.title).status})
            </div>
            <div>
              <strong>Description:</strong>{" "}
              {getDescriptionLengthStatus(config.description).length} chars (
              {getDescriptionLengthStatus(config.description).status})
            </div>
          </div>
        </div>

        <h2 className="text-2xl font-semibold mt-8 mb-4">
          Open Graph Preview (Mock Social Card)
        </h2>
        <div className="bg-gray-900 text-gray-100 border border-gray-700 rounded-lg overflow-hidden mb-4">
          <div className="bg-gray-800 h-48 flex items-center justify-center border-b border-gray-700">
            <span className="text-gray-500 text-sm">OG image (mock)</span>
          </div>
          <div className="p-4 space-y-2">
            <div className="text-blue-400 text-sm font-semibold">
              {config.canonicalUrl || config.path || "N/A"}
            </div>
            <div className="text-white text-lg font-semibold leading-tight">
              {config.title || "N/A"}
            </div>
            <div className="text-gray-300 text-sm leading-relaxed">
              {config.description || "N/A"}
            </div>
          </div>
        </div>

        <h2 className="text-2xl font-semibold mt-8 mb-4">Diagnostics</h2>
        <div className="bg-gray-900 text-gray-100 border border-gray-700 rounded-lg p-4 space-y-1">
          <div>
            <strong>Role:</strong> {config.role}
          </div>
          <div>
            <strong>Slug:</strong> {slugify(config.role)}
          </div>
          <div>
            <strong>Keywords count:</strong> {config.keywords?.length ?? 0}
          </div>
          <div>
            <strong>Title length:</strong>{" "}
            {getTitleLengthStatus(config.title).length} chars (
            {getTitleLengthStatus(config.title).status})
          </div>
          <div>
            <strong>Description length:</strong>{" "}
            {getDescriptionLengthStatus(config.description).length} chars (
            {getDescriptionLengthStatus(config.description).status})
          </div>
        </div>

        {config.sections && config.sections.length > 0 && (
          <>
            <h2 className="text-2xl font-semibold mt-8 mb-4">Content Blocks</h2>
            <div className="space-y-6">
              {config.sections.map((section) => (
                <div
                  key={section.id}
                  className="bg-gray-900 text-gray-100 border border-gray-700 rounded-lg p-4"
                >
                  <h3 className="text-xl font-semibold mb-2">{section.title}</h3>
                  <ul className="list-disc list-inside text-sm text-gray-200 space-y-1">
                    {section.items.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

