// app/remote-jobs/[slug]/components/JobTrends.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface JobTrendsProps {
  slots: PremiumSlots;
}

export default function JobTrends({ slots }: JobTrendsProps) {
  const jobTrends = slots.jobTrends;

  if (!jobTrends) {
    return null;
  }

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-border rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
          Job Trends
        </h2>
        
        <p className="text-wa-text-secondary text-sm leading-relaxed">
          {/* TREND LABEL — support new + old shape */}
          {jobTrends?.trendLabel ??
            ((jobTrends as any)?.trend === "up"
              ? "Trending up"
              : (jobTrends as any)?.trend === "down"
              ? "Trending down"
              : "Stable")}

          {" — "}

          {/* JOB COUNT — support new + old shape */}
          {typeof (jobTrends as any)?.addedLast30Days === "number"
            ? `${(jobTrends as any).addedLast30Days} new jobs in the last 30 days`
            : typeof jobTrends?.jobsLast30d === "number"
            ? `${jobTrends.jobsLast30d} new jobs in the last 30 days`
            : "0 new jobs in the last 30 days"}
        </p>
      </div>
    </section>
  );
}
