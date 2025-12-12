// app/remote-jobs/[slug]/components/insights-ui/RelatedRolesInsights.tsx

import type { RoleInsightsData } from "@/lib/roles/get-role-insights-data";

type RelatedRoleItem = RoleInsightsData["relatedRoles"][number];

interface RelatedRolesInsightsProps {
  relatedRoles: RelatedRoleItem[];
}

export function RelatedRolesInsights({ relatedRoles }: RelatedRolesInsightsProps) {
  if (!relatedRoles || relatedRoles.length === 0) {
    // Secara teori gak boleh kosong lagi setelah enrichment,
    // tapi untuk safety di layout mending hide aja daripada nunjukin empty state jelek.
    return null;
  }

  return (
    <section aria-label="Related roles">
      <div className="rounded-2xl border border-wa-border-subtle bg-wa-surface-elevated px-6 py-5 space-y-4">
        <h3 className="text-xs font-semibold tracking-wide text-wa-text-secondary uppercase">
          Career Paths Related to This Role
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {relatedRoles.map((role) => (
            <a
              key={role.slug}
              href={`/remote-jobs/${role.slug}`}
              className="group block rounded-xl border border-wa-border-subtle bg-wa-surface-base px-4 py-3 hover:border-wa-border-strong hover:bg-wa-surface-elevated transition-colors"
            >
              <div className="text-sm font-medium text-wa-text-primary group-hover:text-wa-text-emphasis">
                {role.title}
              </div>
              {role.matchScore != null && (
                <div className="mt-1 text-[11px] text-wa-text-subtle">
                  {role.matchScore}% match
                </div>
              )}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
