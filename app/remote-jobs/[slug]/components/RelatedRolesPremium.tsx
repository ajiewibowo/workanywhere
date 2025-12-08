// app/remote-jobs/[slug]/components/RelatedRolesPremium.tsx

import Link from "next/link";
import { capitalizeSlug } from "@/lib/utils/capitalize-slug";

interface RelatedRolesPremiumProps {
  related: string[];
}

export default function RelatedRolesPremium({ related }: RelatedRolesPremiumProps) {
  if (!related || related.length === 0) {
    return null;
  }

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Related Roles
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {related.map((slug) => {
          const title = capitalizeSlug(slug);
          // Static placeholder match score
          const matchScore = Math.floor(Math.random() * 20) + 80; // 80-100%

          return (
            <Link
              key={slug}
              href={`/remote-jobs/${slug}`}
              className="rounded-xl bg-wa-surface-2 p-4 border border-wa-surface-3 hover:border-wa-accent hover:bg-wa-surface-3 transition shadow-sm"
            >
              <div className="flex flex-col gap-2">
                {/* Role title */}
                <div className="text-sm font-medium text-wa-text-primary">
                  {title}
                </div>
                
                {/* Match score */}
                <div className="text-xs text-wa-text-secondary">
                  {matchScore}% match
                </div>
                
                {/* Skill tags (2-3) */}
                <div className="flex flex-wrap gap-1 mt-1">
                  {["Remote", "Tech"].slice(0, 2).map((tag) => (
                    <span
                      key={tag}
                      className="text-xs px-2 py-0.5 rounded-full bg-wa-surface-3 text-wa-text-secondary"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
