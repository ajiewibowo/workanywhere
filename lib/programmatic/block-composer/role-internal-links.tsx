import Link from "next/link";
import { getInternalLinksForRole } from "../data/get-internal-links";

interface RoleInternalLinksBlockProps {
  roleSlug: string;
  categoryLabel?: string;
}

/**
 * Internal Links Block v1
 * Displays 4-8 relevant internal links (roles + category pages)
 * Server component - uses getInternalLinksForRole() helper
 * Part of Phase 5 Experience Layer - Internal Linking feature
 */
export async function RoleInternalLinksBlock({
  roleSlug,
  categoryLabel,
}: RoleInternalLinksBlockProps) {
  const links = await getInternalLinksForRole(roleSlug);

  // Empty state - no links (should not happen due to fallbacks)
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
        <ul className="space-y-1">
          {links.map((link) => (
            <li key={link.slug}>
              <Link
                href={link.slug}
                className="group flex items-center justify-between rounded-xl px-2 py-2.5 body-sm text-secondary hover:text-primary hover:bg-slate-100 dark:hover:bg-slate-800/80 transition"
              >
                <div className="flex items-center gap-2 flex-1">
                  <svg
                    className="w-4 h-4 flex-shrink-0 text-slate-400 group-hover:text-blue-500 dark:text-slate-500 dark:group-hover:text-blue-400 transition-colors"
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
                  <span className="font-medium">{link.label}</span>
                </div>
                {link.context && (
                  <span className="body-xs text-muted">
                    {link.context}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
