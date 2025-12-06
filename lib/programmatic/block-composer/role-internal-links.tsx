import Link from "next/link";
import { getInternalLinksForRole } from "../data/role-internal-links";
import { getRolePath } from "../entity-resolver";
import { ProgrammaticRoleSlug } from "../types";

interface RoleInternalLinksBlockProps {
  roleSlug: ProgrammaticRoleSlug;
  categoryLabel?: string;
}

/**
 * Internal Links Block v1
 * Displays 4-8 relevant internal links (roles + category pages)
 * Server component - uses getInternalLinksForRole() helper
 * Part of Phase 5 Experience Layer - Internal Linking feature
 */
export function RoleInternalLinksBlock({
  roleSlug,
  categoryLabel,
}: RoleInternalLinksBlockProps) {
  const internalLinks = getInternalLinksForRole(roleSlug);
  const links = internalLinks.moreInRole;

  // Empty state - no links
  if (links.length === 0) {
    return null;
  }

  // Determine heading based on category
  const heading = categoryLabel
    ? `More in ${categoryLabel}`
    : "Explore more remote roles";

  return (
    <section className="mb-8">
      <h2 className="h3 mb-3">
        {heading}
      </h2>
      <div className="rounded-2xl border border-subtle bg-card p-4 sm:p-5 shadow-sm">
        <ul className="grid gap-2 md:grid-cols-2">
          {links.map((link) => {
            // Extract role slug from legacy path format
            const roleSlug = link.slug.replace(/^\/remote-jobs\//, '');
            return (
            <li key={link.slug}>
              <Link
                href={getRolePath(roleSlug)}
                className="group flex items-center justify-between rounded-xl px-2 py-2.5 body-sm text-secondary hover:bg-slate-100 dark:hover:bg-slate-800/80 transition"
              >
                <div className="flex items-center gap-2 flex-1">
                  <svg
                    className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-slate-700 dark:text-slate-500 dark:group-hover:text-slate-300 transition-colors"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                  <span className="font-medium group-hover:text-slate-900 dark:group-hover:text-slate-50">{link.label}</span>
                </div>
              </Link>
            </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
