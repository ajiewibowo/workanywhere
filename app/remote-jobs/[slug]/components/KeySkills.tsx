// app/remote-jobs/[slug]/components/KeySkills.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface KeySkillsProps {
  slots: PremiumSlots;
}

export default function KeySkills({ slots }: KeySkillsProps) {
  const skills = slots.keySkills || [];

  if (!skills.length) {
    return null;
  }

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Key Skills
      </h2>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {skills.map((skill) => (
          <span
            key={skill}
            className="rounded-full px-3 py-1 text-sm bg-wa-surface-2 text-wa-text-primary"
          >
            {skill}
          </span>
        ))}
      </div>
    </section>
  );
}
