// app/remote-jobs/[slug]/components/JobTrends.tsx

import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface JobTrendsProps {
  slots: RoleSlotPayload;
}

export default function JobTrends({ slots }: JobTrendsProps) {
  // Ensure marketSignals is always a string
  const marketSignals = typeof slots.marketSignals === "string" 
    ? slots.marketSignals 
    : typeof slots.marketSignals === "object" && slots.marketSignals !== null
    ? JSON.stringify(slots.marketSignals)
    : "";

  // Only render if marketSignals exist
  if (!marketSignals) {
    return null;
  }

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-border rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
          Job Trends
        </h2>
        <p className="text-wa-text-secondary text-sm leading-relaxed">
          {marketSignals}
        </p>
      </div>
    </section>
  );
}
