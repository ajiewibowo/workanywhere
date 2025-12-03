import { getRoleKeywords } from "../utils/get-role-keywords";
import { ProgrammaticRoleSlug } from "../types";

interface RoleKeywordsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Role Keywords Block v1 - Search Intent & Related Keywords
 * Shows "Users also search for..." style keyword chips
 * Server component - reads from static keyword clusters
 */
export function RoleKeywordsBlock({ roleSlug }: RoleKeywordsBlockProps) {
  const keywords = getRoleKeywords(roleSlug);

  // Don't render if no keywords available
  if (keywords.length === 0) {
    return null;
  }

  return (
    <section className="mb-8">
      <div className="rounded-2xl border border-subtle bg-card dark:bg-card shadow-sm p-4 sm:p-6 dark:shadow-sm">
        <h2 className="h3 mb-3">
          People Also Search For
        </h2>
        <p className="body-sm text-muted mb-4">
          Common search terms related to this role.
        </p>

        <div className="flex flex-wrap gap-1.5 mt-3">
          {keywords.map((keyword, index) => (
            <span
              key={index}
              className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300"
            >
              {keyword
                .split(" ")
                .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                .join(" ")}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
