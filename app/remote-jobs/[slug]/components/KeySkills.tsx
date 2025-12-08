// app/remote-jobs/[slug]/components/KeySkills.tsx

import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface KeySkillsProps {
  slots: RoleSlotPayload;
}

export default function KeySkills({ slots }: KeySkillsProps) {
  const skills = slots.keySkills || [];

  if (!skills.length) {
    return null; // recover-safe
  }

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Key Skills
      </h2>

      <div className="flex flex-wrap gap-3">
        {skills.map((skill) => (
          <span
            key={skill}
            className="
              px-3 py-1.5 
              bg-wa-surface-2 
              text-wa-text-primary/90 
              border border-wa-border
              rounded-full 
              text-sm 
              shadow-sm
              hover:bg-wa-surface-3 
              transition
            "
          >
            {skill}
          </span>
        ))}
      </div>
    </section>
  );
}
