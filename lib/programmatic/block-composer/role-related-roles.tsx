import Link from "next/link";
import { getRelatedRoles } from "../graph/role-graph-builder";
import { getRoleConfig } from "../role-factory/RoleFactory";
import { getRoleSemantic } from "../semantic/role-semantic-store";
import { ProgrammaticRoleSlug } from "../types";
import { getRolePath } from "../entity-resolver";
import { SectionHeading } from "../templates/Heading";

interface RoleRelatedRolesBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Helper: Extract shared skills between two roles
 * Uses semantic data (coreSkills + keywords fallback)
 */
function getSharedSkills(sourceSlug: string, targetSlug: string): string[] {
  const source = getRoleSemantic(sourceSlug);
  const target = getRoleSemantic(targetSlug);

  if (!source || !target) return [];

  const a = new Set(
    (source.coreSkills ?? []).map((s) => s.toLowerCase().trim()),
  );
  const b = new Set(
    (target.coreSkills ?? []).map((s) => s.toLowerCase().trim()),
  );

  const shared: string[] = [];
  for (const skill of a) {
    if (b.has(skill)) shared.push(skill);
  }

  // fallback ke keywords kalau coreSkills kosong
  if (shared.length === 0) {
    const ak = new Set(
      (source.keywords ?? []).map((s) => s.toLowerCase().trim()),
    );
    const bk = new Set(
      (target.keywords ?? []).map((s) => s.toLowerCase().trim()),
    );
    for (const kw of ak) {
      if (bk.has(kw)) shared.push(kw);
    }
  }

  return shared.slice(0, 3);
}

/**
 * Related Roles Block v3 (Knowledge Graph v2)
 * Displays related career paths using pre-built Knowledge Graph v2
 * Server component - uses getRelatedRoles() from role-graph-builder
 * Part of Phase 6 - Knowledge Graph v2 Integration
 */
export function RoleRelatedRolesBlock({
  roleSlug,
}: RoleRelatedRolesBlockProps) {
  // Get related roles from Knowledge Graph v2 (pre-built, instant lookup)
  const graphRelated = getRelatedRoles(roleSlug, 6);

  // Build rich related roles data with shared skills
  const relatedRoles = graphRelated.map((item) => {
    const cfg = getRoleConfig(item.slug);
    const sharedSkills = getSharedSkills(roleSlug, item.slug);
    const matchPercent = Math.round(item.score * 100);

    return {
      slug: item.slug,
      title: cfg?.title ?? item.slug,
      sharedSkills,
      matchPercent,
    };
  });

  // Empty state - no related roles found
  if (relatedRoles.length === 0) {
    return (
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-5 sm:p-6 transition-all duration-200">
        <h2 className="text-xl font-semibold mb-3 text-wa-primary">
          Career Paths Related to This Role
        </h2>
        <p className="text-sm text-wa-muted">
          Career paths for this role vary widely depending on company needs and individual skill focus.
        </p>
      </section>
    );
  }

  return (
    <section>
      <SectionHeading>Career Paths Related to This Role</SectionHeading>
      <div className="grid gap-4 md:gap-5 md:grid-cols-2">
        {relatedRoles.map((r) => (
          <div
            key={r.slug}
            className="flex flex-col rounded-xl bg-wa-surface-1 border border-wa-subtle p-5 md:p-6 shadow-sm hover:bg-wa-surface-2 hover:border-wa-strong hover:shadow-md transition-all duration-200"
          >
            <div className="flex justify-between items-start gap-3">
              <div className="flex-1 min-w-0 space-y-2">
                <h3 className="text-base font-semibold leading-snug">
                  <Link
                    href={getRolePath(r.slug)}
                    className="text-wa-primary hover:text-wa-primary/80 transition-colors"
                  >
                    {r.title}
                  </Link>
                </h3>
                {r.sharedSkills.length > 0 && (
                  <>
                    <p className="text-sm leading-relaxed text-wa-muted">
                      Shared expertise in {r.sharedSkills.join(", ")}.
                    </p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {r.sharedSkills.map((skill) => (
                        <span
                          key={skill}
                          className="rounded-full border border-wa-subtle bg-wa-surface-2 px-2.5 py-0.5 text-xs text-wa-secondary"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
              <span className="text-xs font-medium text-wa-muted whitespace-nowrap">
                {typeof r.matchPercent === "number"
                  ? `${r.matchPercent}%`
                  : "Match"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
