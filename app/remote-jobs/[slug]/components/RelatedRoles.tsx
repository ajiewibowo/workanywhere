// app/remote-jobs/[slug]/components/RelatedRoles.tsx

import Link from "next/link";
import { capitalizeSlug } from "@/lib/utils/capitalize-slug";
import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface RelatedRolesProps {
  slots: RoleSlotPayload;
}

export default function RelatedRoles({ slots }: RelatedRolesProps) {
  const related = slots.relatedRoles || [];

  if (!related.length) return null;

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Related Roles
      </h2>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {related.map((slug) => {
          const title = capitalizeSlug(slug);

          return (
            <Link
              key={slug}
              href={`/remote-jobs/${slug}`}
              className="
                group
                block
                bg-wa-surface-2
                border border-wa-border
                rounded-xl
                p-4
                hover:border-wa-accent
                hover:bg-wa-surface-3
                transition
                shadow-sm
              "
            >
              <div className="flex flex-col gap-2">
                <div className="text-sm font-medium text-wa-text-primary group-hover:text-wa-accent">
                  {title}
                </div>
                <div className="text-xs text-wa-text-secondary">
                  Explore remote {title.toLowerCase()} roles.
                </div>
                <div className="mt-2 text-xs text-wa-accent flex items-center gap-1">
                  <span>View role</span>
                  <span aria-hidden>→</span>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
