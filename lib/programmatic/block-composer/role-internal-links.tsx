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
      <h2 className="text-xl font-semibold mb-4 text-slate-900 dark:!text-slate-100">
        {heading}
      </h2>
      <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-slate-50 to-gray-50 dark:from-slate-900/30 dark:to-gray-900/30 p-6">
        <ul className="space-y-3">
          {links.map((link) => (
            <li key={link.slug}>
              <Link
                href={link.slug}
                className="group flex items-start text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 transition-colors"
              >
                <svg
                  className="w-5 h-5 mt-0.5 mr-2 flex-shrink-0 text-gray-400 dark:text-gray-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors"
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
                <div className="flex-1">
                  <span className="text-base font-medium">{link.label}</span>
                  {link.context && (
                    <span className="ml-2 text-sm text-slate-600 dark:text-slate-400">
                      {link.context}
                    </span>
                  )}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
