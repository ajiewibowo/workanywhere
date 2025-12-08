// app/remote-jobs/[slug]/components/Responsibilities.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface ResponsibilitiesProps {
  slots: PremiumSlots;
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

      <ul className="space-y-2 text-sm">
        {responsibilities.map((responsibility, index) => (
          <li key={index}>{responsibility}</li>
        ))}
      </ul>
    </section>
  );
}
