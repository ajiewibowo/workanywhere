// app/remote-jobs/[slug]/components/HeroSection.tsx

import { capitalizeSlug } from "@/lib/utils/capitalize-slug";
import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface HeroSectionProps {
  slug: string;
  slots: RoleSlotPayload;
}

export default function HeroSection({ slug, slots }: HeroSectionProps) {
  const roleTitle = capitalizeSlug(slug);
  
  // Ensure overview is always a string
  const overview = typeof slots.overview === "string" 
    ? slots.overview 
    : typeof slots.overview === "object" && slots.overview !== null
    ? JSON.stringify(slots.overview)
    : "This role plays an important part in modern remote-friendly teams.";
  const truncatedOverview = overview.length > 220 ? `${overview.slice(0, 220)}...` : overview;

  return (
    <section className="flex flex-col gap-6">
      {/* H1 Title */}
      <h1 className="text-4xl font-bold tracking-tight text-wa-text-primary capitalize">
        {roleTitle}
      </h1>

      {/* Overview / Summary */}
      <p className="text-wa-text-secondary text-lg leading-relaxed max-w-3xl">
        {truncatedOverview}
      </p>

      {/* Skills Tags */}
      {slots.keySkills?.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {slots.keySkills.slice(0, 6).map((skill) => (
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
