import Link from "next/link";
import { getRelatedRolesForSlug } from "../role-linking/role-linking";
import { ProgrammaticRoleSlug } from "../types";
import { resolveProgrammaticRole } from "../entity-resolver";

interface RoleRelatedRolesBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Related Roles Block v2
 * Displays related career paths based on knowledge graph + skill overlap
 * Server component - uses getRelatedRolesForSlug() engine
 * Part of Phase 4 Experience Layer - Related Roles feature
 */
export async function RoleRelatedRolesBlock({
  roleSlug,
}: RoleRelatedRolesBlockProps) {
  const relatedRoles = await getRelatedRolesForSlug(roleSlug, 6);

  // Empty state - no related roles found
  if (relatedRoles.length === 0) {
    return (
      <section className="mb-8">
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-900/30 dark:to-gray-900/30 p-6">
          <h2 className="text-xl font-semibold mb-2 text-slate-900 dark:!text-slate-100">
            Related Roles
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            No related roles to show yet.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="mb-8">
      <h2 className="text-xl font-semibold mb-4 text-slate-900 dark:!text-slate-100">
        Related Roles
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {relatedRoles.map((role) => {
          const roleConfig = resolveProgrammaticRole(role.slug);
          const roleUrl = roleConfig?.path || `/remote-jobs/${role.slug}`;
          const similarityPercent = Math.round(role.combinedScore * 100);

          return (
            <Link
              key={role.slug}
              href={roleUrl}
              className="block rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4 hover:border-blue-400 dark:hover:border-blue-600 hover:shadow-md transition-all duration-200"
            >
              {/* Header: Title + Similarity */}
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 flex-1">
                  {role.title}
                </h3>
                <span className="ml-3 inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/50 dark:text-blue-200">
                  {similarityPercent}% match
                </span>
              </div>

              {/* Reason */}
              <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                {role.reason}
              </p>

              {/* Shared Skills Badges (max 5) */}
              {role.sharedSkills.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {role.sharedSkills.slice(0, 5).map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300 border border-gray-200 dark:border-gray-700"
                    >
                      {skill}
                    </span>
                  ))}
                  {role.sharedSkills.length > 5 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium text-gray-500 dark:text-gray-500">
                      +{role.sharedSkills.length - 5} more
                    </span>
                  )}
                </div>
              )}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
