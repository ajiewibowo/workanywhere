// app/remote-jobs/[slug]/components/Responsibilities.tsx

import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface ResponsibilitiesProps {
  slots: RoleSlotPayload;
}

export default function Responsibilities({ slots }: ResponsibilitiesProps) {
  const responsibilities = slots.responsibilities || [];

  if (!responsibilities.length) {
    return null;
  }

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Key Responsibilities
      </h2>

      <ul className="space-y-3">
        {responsibilities.map((responsibility, index) => (
          <li
            key={index}
            className="flex items-start gap-3 text-wa-text-secondary"
          >
            <span className="text-wa-accent mt-1.5">•</span>
            <span className="leading-relaxed">{responsibility}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
