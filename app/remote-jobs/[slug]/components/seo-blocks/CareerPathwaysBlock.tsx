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
      <h2 className="text-xl font-semibold">Career Pathways</h2>
      <p className="text-sm text-wa-text-secondary mb-4">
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
              className="inline-flex items-center px-3 py-1.5 rounded-md text-sm font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle hover:bg-wa-surface-3 hover:border-wa-strong transition-colors"
            >
              {title}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
