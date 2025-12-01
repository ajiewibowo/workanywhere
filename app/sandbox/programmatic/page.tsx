import Link from "next/link";
import { getAllRoleBaseConfigs } from "@/lib/sandbox/programmatic/mappers/roleConfigMapper";
import { generatePageConfig } from "@/lib/sandbox/programmatic/engine/coreEngine";
import { slugify } from "@/lib/sandbox/programmatic/helpers/stringHelpers";
import { toTitleCase } from "@/lib/sandbox/programmatic/helpers/stringHelpers";

/**
 * Index page untuk Programmatic Roles (Sandbox)
 * Menampilkan daftar semua role yang didukung engine dengan health/completion indicators
 */
export default async function ProgrammaticRolesIndexPage() {
  const roles = getAllRoleBaseConfigs();

  // Generate config untuk setiap role di server
  const rolesWithConfig = await Promise.all(
    roles.map(async (roleConfig) => {
      const config = generatePageConfig(roleConfig.role);
      
      // Calculate completion indicators
      const hasKeywords = config?.keywords && config.keywords.length > 0;
      const hasSections = config?.sections && config.sections.length > 0;
      const hasUrlPreview = !!(config?.slug && config?.path && config?.canonicalUrl);
      
      const completionCount = [hasKeywords, hasSections, hasUrlPreview].filter(Boolean).length;

      return {
        roleConfig,
        config,
        hasKeywords: hasKeywords ?? false,
        hasSections: hasSections ?? false,
        hasUrlPreview: hasUrlPreview ?? false,
        completionCount,
      };
    })
  );

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl md:text-4xl font-bold mb-4">
          Programmatic Roles (Sandbox)
        </h1>
        <p className="text-lg text-gray-300 mb-8">
          Browse all supported roles in the programmatic engine. Click on any
          role to view its generated configuration and diagnostics.
        </p>

        <ul className="space-y-3">
          {rolesWithConfig.map(({ roleConfig, completionCount, hasKeywords, hasSections, hasUrlPreview }) => {
            const roleSlug = slugify(roleConfig.role);
            const roleTitle = toTitleCase(roleConfig.role);

            return (
              <li key={roleConfig.role}>
                <Link
                  href={`/sandbox/programmatic/${roleSlug}`}
                  className="block bg-gray-900 text-gray-100 border border-gray-700 rounded-lg p-4 hover:border-gray-600 hover:bg-gray-800 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex flex-col gap-2">
                        <h2 className="text-xl font-semibold mb-1">{roleTitle}</h2>
                        <div className="flex flex-wrap gap-3 text-sm text-gray-400">
                          {roleConfig.category && (
                            <span>
                              <strong>Category:</strong> {roleConfig.category}
                            </span>
                          )}
                          {roleConfig.seniorityHint && (
                            <span>
                              <strong>Seniority:</strong> {roleConfig.seniorityHint}
                            </span>
                          )}
                          {!roleConfig.category && !roleConfig.seniorityHint && (
                            <span className="text-gray-500">—</span>
                          )}
                        </div>
                        <div className="mt-2 text-sm">
                          <span className="inline-flex items-center rounded-full border border-gray-700 px-2 py-0.5 text-xs text-gray-200 bg-gray-900">
                            Completion: {completionCount}/3
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-gray-500">
                          {hasKeywords ? "Meta" : "Meta missing"} ·{" "}
                          {hasSections ? "Content" : "Content missing"} ·{" "}
                          {hasUrlPreview ? "URL" : "URL missing"}
                        </div>
                      </div>
                    </div>
                    <div className="ml-4 text-gray-500">→</div>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}

