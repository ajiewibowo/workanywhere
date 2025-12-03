import { getQuickFactsForRole } from "../data/role-quick-facts";
import { ProgrammaticRoleSlug } from "../types";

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
  const facts = getQuickFactsForRole(roleSlug);

  if (!facts.length) {
    return null;
  }

  return (
    <section
      className="rounded-2xl border border-subtle bg-card dark:bg-card shadow-sm p-4 sm:p-6 dark:shadow-sm
                 text-slate-900 dark:text-slate-50"
    >
      <h2 className="mb-4 text-base font-semibold tracking-tight text-slate-900 dark:text-slate-50">
        Quick Facts
      </h2>
      <ul className="space-y-3">
        {facts.map((fact) => (
          <li
            key={fact.id}
            className="flex items-start justify-between gap-3"
          >
            <div className="flex-1">
              <div className="text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {fact.label}
              </div>
              <div className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-50">
                {fact.value}
              </div>
            </div>
            {fact.tag && (
              <span
                className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold
                           bg-emerald-100 text-emerald-700
                           dark:bg-emerald-500/10 dark:text-emerald-300"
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
