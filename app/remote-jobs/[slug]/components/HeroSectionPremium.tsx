// app/remote-jobs/[slug]/components/HeroSectionPremium.tsx

import { capitalizeSlug } from "@/lib/utils/capitalize-slug";
import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface HeroSectionPremiumProps {
  slug: string;
  slots: PremiumSlots;
}

export default function HeroSectionPremium({ slug, slots }: HeroSectionPremiumProps) {
  const roleTitle = capitalizeSlug(slug);
  const overview = slots.overview || "This role plays an important part in modern remote-friendly teams.";
  
  // Extract first 1-2 sentences for overview
  const sentences = overview.split(/[.!?]+/).filter(s => s.trim().length > 0);
  const shortOverview = sentences.slice(0, 2).join(". ").trim() + (sentences.length > 0 ? "." : "");
  
  // Get max 5 skills for quick tags
  const quickSkills = slots.keySkills?.slice(0, 5) || [];

  return (
    <section className="flex flex-col gap-6">
      {/* H1 Title */}
      <h1 className="text-4xl font-bold tracking-tight text-wa-text-primary capitalize">
        {roleTitle}
      </h1>

      {/* Overview / Summary - 1-2 sentences */}
      <p className="text-wa-text-secondary text-lg leading-relaxed max-w-3xl">
        {shortOverview}
      </p>

      {/* Badges */}
      <div className="flex flex-wrap gap-2">
        <span className="rounded-full px-3 py-1 text-sm bg-wa-surface-2 text-wa-text-primary border border-wa-surface-3">
          Remote-friendly
        </span>
        <span className="rounded-full px-3 py-1 text-sm bg-wa-surface-2 text-wa-text-primary border border-wa-surface-3">
          Mid-Senior
        </span>
      </div>

      {/* Quick skill tags (max 5) */}
      {quickSkills.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {quickSkills.map((skill) => (
            <span
              key={skill}
              className="rounded-full px-3 py-1 text-sm bg-wa-surface-2 text-wa-text-primary border border-wa-surface-3"
            >
              {skill}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
