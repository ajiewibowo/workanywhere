import Link from "next/link";
import { getInternalLinksForRole } from "../data/role-internal-links";
import { ProgrammaticRoleSlug } from "../types";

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
    <section className="mb-8">
      <div className="rounded-2xl border border-subtle bg-card dark:bg-card shadow-sm p-4 sm:p-6 dark:shadow-sm">
        <h2 className="h3 mb-3">
          People Also Search For
        </h2>
        <p className="body-sm text-muted mb-4">
          Related roles you might be interested in.
        </p>

        <div className="flex flex-wrap gap-1.5 mt-3">
          {links.map((link) => (
            <Link
              key={link.slug}
              href={link.slug}
              className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-700/80 transition-colors"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
