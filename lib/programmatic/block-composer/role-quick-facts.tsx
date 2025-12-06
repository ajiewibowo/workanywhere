import { getQuickFactsForRole } from "../data/role-quick-facts";
import { ProgrammaticRoleSlug } from "../types";
import { normalizeRoleSlug } from "../utils/normalize-role-slug";

interface RoleQuickFactsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Quick Facts Block v2 - Static Config-Based Approach
 * Shows 6-8 key facts per role from static config
 * Server component - synchronous, type-safe
 */
export function RoleQuickFactsBlock({
  roleSlug,
}: RoleQuickFactsBlockProps) {
  const normalizedSlug = normalizeRoleSlug(roleSlug);
  const facts = getQuickFactsForRole(normalizedSlug);

  if (!facts.length) {
    return null;
  }

  return (
    <section
      className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm
                 p-4 sm:p-6 transition-all duration-200"
    >
      <h2 className="mb-4 text-base font-semibold tracking-tight text-wa-primary">
        Quick Facts
      </h2>
      <ul className="space-y-3 divide-y divide-wa-subtle">
        {facts.map((fact) => (
          <li
            key={fact.id}
            className="flex items-start justify-between gap-3 pt-3 first:pt-0 first:border-0"
          >
            <div className="flex-1">
              {fact.label && (
                <div className="text-[11px] font-medium uppercase tracking-wide text-wa-muted">
                  {fact.label}
                </div>
              )}
              <div className={fact.label ? "mt-0.5 text-sm font-semibold text-wa-primary" : "text-sm font-semibold text-wa-primary"}>
                {fact.value}
              </div>
            </div>
            {fact.tag && (
              <span
                className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300"
              >
                {fact.tag}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
