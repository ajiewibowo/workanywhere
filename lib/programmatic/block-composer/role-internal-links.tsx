import Link from "next/link";
import { getInternalLinksForRole } from "../data/role-internal-links";
import { getRolePath } from "../entity-resolver";
import { ProgrammaticRoleSlug } from "../types";
import { SectionHeading } from "../templates/Heading";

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
    <section className="space-y-4 md:space-y-6">
      <SectionHeading>{heading}</SectionHeading>
      <div className="rounded-2xl border border-wa-subtle bg-wa-surface-1 p-4 sm:p-6 shadow-sm">
        <ul className="grid gap-3 md:grid-cols-2">
          {links.map((link) => {
            // Extract role slug from legacy path format
            const roleSlug = link.slug.replace(/^\/remote-jobs\//, '');
            return (
            <li key={link.slug}>
              <Link
                href={getRolePath(roleSlug)}
                className="group flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm text-wa-secondary hover:bg-wa-surface-2 hover:text-wa-primary transition-colors"
              >
                <svg
                  className="w-4 h-4 flex-shrink-0 text-wa-muted group-hover:text-wa-primary transition-colors"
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
              </Link>
            </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
