// app/remote-jobs/[slug]/components/seo-blocks/CareerPathwaysBlock.tsx

import Link from "next/link";
import { getRolePath } from "@/lib/programmatic/entity-resolver";
import { getRoleConfig } from "@/lib/programmatic/role-factory/RoleFactory";

interface CareerPathwaysBlockProps {
  items: string[];
}

export function CareerPathwaysBlock({ items }: CareerPathwaysBlockProps) {
  if (!items.length) return null;

  return (
    <section className="space-y-4">
      <h2 className="text-lg sm:text-xl font-semibold text-neutral-900 dark:text-neutral-50">Career Pathways</h2>
      <p className="text-sm text-neutral-600 dark:text-neutral-400">
        Related roles you might consider exploring:
      </p>
      <div className="flex flex-wrap gap-2">
        {items.map((slug) => {
          const config = getRoleConfig(slug);
          const title = config?.title ?? slug;
          return (
            <Link
              key={slug}
              href={getRolePath(slug)}
              className="inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium bg-neutral-100 text-neutral-800 border border-neutral-200/60 hover:bg-neutral-200 transition-colors dark:!bg-neutral-900/80 dark:!border-neutral-700 dark:text-neutral-100 dark:hover:!bg-neutral-900/90"
            >
              {title}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
