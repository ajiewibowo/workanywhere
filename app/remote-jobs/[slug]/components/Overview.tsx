// app/remote-jobs/[slug]/components/Overview.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface OverviewProps {
  slots: PremiumSlots;
}

export default function Overview({ slots }: OverviewProps) {
  if (!slots.overview) {
    return null;
  }

  return (
    <section className="w-full">
      <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
        Overview
      </h2>
      <p className="text-wa-text-secondary text-base leading-relaxed max-w-3xl">
        {slots.overview}
      </p>
    </section>
  );
}
