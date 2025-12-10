// app/remote-jobs/[slug]/components/RelatedRoles.tsx

import Link from "next/link";
import { capitalizeSlug } from "@/lib/utils/capitalize-slug";
import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface RelatedRolesProps {
  slots: PremiumSlots;
}

export default function RelatedRoles({ slots }: RelatedRolesProps) {
  const related = slots.relatedRoles || [];

  if (!related.length) return null;

  return (
    <section className="w-full mt-10 mb-12">
      <h2 className="text-xl font-semibold tracking-tight text-wa-text-primary mb-6">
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
                rounded-lg
                border
                bg-card
                p-4
                hover:bg-accent
                hover:text-accent-foreground
                transition
                text-sm
              "
            >
              <div className="flex flex-col gap-1.5">
                <div className="font-medium tracking-tight">
                  {title}
                </div>
                <div className="text-xs text-muted-foreground group-hover:text-accent-foreground/80">
                  Explore remote {title.toLowerCase()} roles
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
