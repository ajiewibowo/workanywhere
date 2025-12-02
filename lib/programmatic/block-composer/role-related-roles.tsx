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
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-5 sm:p-6 dark:border-slate-800/60 dark:bg-slate-900/40 dark:shadow-sm">
          <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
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
      <h2 className="text-xs font-semibold tracking-wide text-slate-500 dark:text-slate-400 uppercase mb-3">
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
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm hover:border-slate-300 hover:shadow-md transition dark:border-slate-800/60 dark:bg-slate-900/40 dark:hover:border-slate-600"
            >
              {/* Header: Title + Similarity */}
              <div className="flex items-start justify-between mb-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-50 flex-1">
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
                      className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                    >
                      {skill}
                    </span>
                  ))}
                  {role.sharedSkills.length > 5 && (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium text-slate-500 dark:text-slate-500">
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
