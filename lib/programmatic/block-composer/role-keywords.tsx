import Link from "next/link";
import { getInternalLinksForRole } from "../data/role-internal-links";
import { ProgrammaticRoleSlug } from "../types";
import { getRolePath } from "../entity-resolver";
import { BlockHeading } from "../templates/Heading";

interface RoleKeywordsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Role Keywords Block v1 - Search Intent & Related Keywords
 * Shows "People Also Search For" style links
 * Server component - reads from static internal links config
 */
export function RoleKeywordsBlock({ roleSlug }: RoleKeywordsBlockProps) {
  const internalLinks = getInternalLinksForRole(roleSlug);
  const links = internalLinks.peopleAlsoSearchFor;

  // Don't render if no links available
  if (links.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <BlockHeading>People Also Search For</BlockHeading>
      <p className="text-sm md:text-base leading-relaxed text-wa-muted mb-4">
        Related roles you might be interested in.
      </p>

      <div className="flex flex-wrap gap-2">
        {links.map((link) => {
          // Extract role slug from legacy path format
          const roleSlug = link.slug.replace(/^\/remote-jobs\//, '');
          return (
          <Link
            key={link.slug}
            href={getRolePath(roleSlug)}
            className="inline-flex items-center px-3 py-1.5 rounded-md text-xs font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle hover:bg-wa-surface-2 hover:border-wa-strong transition-colors"
          >
            {link.label}
          </Link>
          );
        })}
      </div>
    </section>
  );
}
