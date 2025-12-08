// app/remote-jobs/[slug]/components/HeroSection.tsx

import { capitalizeSlug } from "@/lib/utils/capitalize-slug";
import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface HeroSectionProps {
  slug: string;
  slots: PremiumSlots;
}

export default function HeroSection({ slug, slots }: HeroSectionProps) {
  const roleTitle = capitalizeSlug(slug);
  const overview = slots.overview || "This role plays an important part in modern remote-friendly teams.";

  return (
    <section className="flex flex-col gap-6">
      {/* H1 Title */}
      <h1 className="text-4xl font-bold tracking-tight text-wa-text-primary capitalize">
        {roleTitle}
      </h1>

      {/* Overview / Summary */}
      <p className="text-wa-text-secondary text-lg leading-relaxed max-w-3xl">
        {overview}
      </p>

      {/* Skills Tags */}
      {slots.keySkills?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {slots.keySkills.map((skill) => (
            <span
              key={skill}
              className="px-3 py-1 rounded-full bg-wa-surface-2 text-wa-text-primary/90 text-sm border border-wa-border"
            >
              {skill}
            </span>
          ))}
        </div>
      )}
    </section>
  );
}
