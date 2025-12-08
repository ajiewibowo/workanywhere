// app/remote-jobs/[slug]/components/JobTrendsPremium.tsx

interface JobTrendsPremiumProps {
  slots: {
    jobsLast30d: number;
    trendLabel: string;
  };
}

export default function JobTrendsPremium({ slots }: JobTrendsPremiumProps) {
  const { jobsLast30d, trendLabel } = slots;

  if (jobsLast30d === 0 && !trendLabel) {
    return null;
  }

  // Generate trend text based on data
  const trendText = trendLabel === "Trending up"
    ? `Hiring is trending up in the last 30 days with ${jobsLast30d} new job${jobsLast30d !== 1 ? "s" : ""} posted.`
    : trendLabel === "Declining"
    ? `Hiring activity has declined in the last 30 days with ${jobsLast30d} new job${jobsLast30d !== 1 ? "s" : ""} posted.`
    : jobsLast30d > 0
    ? `Hiring activity remains stable with ${jobsLast30d} new job${jobsLast30d !== 1 ? "s" : ""} posted in the last 30 days.`
    : "Job trends data coming soon.";

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-surface-3 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
          Job Trends
        </h2>
        
        {/* Jobs count */}
        {jobsLast30d > 0 && (
          <div className="mb-3">
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Jobs Last 30 Days
            </div>
            <div className="text-2xl font-semibold text-wa-text-primary">
              {jobsLast30d.toLocaleString()}
            </div>
          </div>
        )}
        
        {/* Trend label */}
        {trendLabel && (
          <div className="mb-3">
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Trend
            </div>
            <div className="text-wa-text-primary font-medium">
              {trendLabel}
            </div>
          </div>
        )}
        
        {/* Trend text */}
        <p className="text-wa-text-secondary text-sm leading-relaxed">
          {trendText}
        </p>
      </div>
    </section>
  );
}
