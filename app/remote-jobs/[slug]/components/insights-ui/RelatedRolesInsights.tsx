// app/remote-jobs/[slug]/components/insights-ui/RelatedRolesInsights.tsx

import type { RoleInsightsData } from "@/lib/roles/get-role-insights-data";

type RelatedRoleItem = RoleInsightsData["relatedRoles"][number];

interface RelatedRolesInsightsProps {
  relatedRoles: RelatedRoleItem[];
}

export function RelatedRolesInsights({ relatedRoles }: RelatedRolesInsightsProps) {
  // HARD GUARD: Validate data structure (anti-corruption layer)
  // Only accept roles with valid slug + title + matchScore (reject AI-generated content)
  const safeRoles = relatedRoles?.filter(
    (r) => r &&
           typeof r.slug === "string" && r.slug.trim() &&
           typeof r.title === "string" && r.title.trim() &&
           typeof r.matchScore === "number"
  ) ?? [];

  if (safeRoles.length === 0) {
    return null;
  }

  // Additional safety check: if ANY role has invalid matchScore, don't render
  if (safeRoles.some(r => typeof r.matchScore !== "number")) {
    console.warn("[RELATED_ROLES_INVALID_SCORE]", safeRoles);
    return null;
  }

  return (
    <section aria-label="Related roles">
      <div className="rounded-2xl border border-wa-border-subtle bg-wa-surface-elevated px-6 py-5 space-y-4">
        <h3 className="text-xs font-semibold tracking-wide text-wa-text-secondary uppercase">
          Career Paths Related to This Role
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {safeRoles.map((role) => (
            <a
              key={role.slug}
              href={`/remote-jobs/${role.slug}`}
              className="group block rounded-xl border border-wa-border-subtle bg-wa-surface-base px-4 py-3 hover:border-wa-border-strong hover:bg-wa-surface-elevated transition-colors"
            >
              <div className="text-sm font-medium text-wa-text-primary group-hover:text-wa-text-emphasis">
                {role.title}
              </div>
              <div className="mt-1 text-xs text-muted-foreground">
                {role.matchScore}% match
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
