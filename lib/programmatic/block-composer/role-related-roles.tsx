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
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-5 sm:p-6 transition-all duration-200">
        <h2 className="text-xl font-semibold mb-3 text-wa-primary">
          Related Roles
        </h2>
        <p className="text-sm text-wa-muted">
          No related roles to show yet.
        </p>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-2xl font-semibold mb-6 text-wa-primary">
        Related Roles
      </h2>
      <div className="space-y-4">
        {relatedRoles.map((role) => {
          const roleConfig = resolveProgrammaticRole(role.slug);
          const roleUrl = roleConfig?.path || `/remote-jobs/${role.slug}`;
          const similarityPercent = Math.round(role.combinedScore * 100);

          return (
            <Link
              key={role.slug}
              href={roleUrl}
              className="flex flex-col rounded-2xl bg-wa-surface-1 border border-wa-subtle p-6 sm:p-7 min-h-[144px] shadow-sm hover:bg-wa-surface-2 hover:border-wa-strong hover:shadow-md transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {/* Header: Title + Similarity */}
              <div className="flex items-start justify-between space-y-1.5 mb-2">
                <h3 className="text-sm font-semibold text-primary flex-1">
                  {role.title}
                </h3>
                <span className="ml-3 inline-flex items-center rounded-full bg-wa-surface-2 px-2 py-0.5 text-[11px] font-medium text-wa-muted border border-wa-subtle">
                  {similarityPercent}% match
                </span>
              </div>

              {/* Reason */}
              <p className="text-xs text-wa-muted mb-3">
                {role.reason}
              </p>

              {/* Shared Skills Badges (max 5) */}
              {role.sharedSkills.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {role.sharedSkills.slice(0, 5).map((skill, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle"
                    >
                      {skill}
                    </span>
                  ))}
                  {role.sharedSkills.length > 5 && (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium text-wa-muted">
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
