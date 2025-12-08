// app/remote-jobs/[slug]/components/MarketInsightsPremium.tsx

interface MarketInsightsPremiumProps {
  slots: {
    activeRoles: number;
    trendLabel: string;
    dominantTech: string[];
  };
  marketSignals?: string;
}

export default function MarketInsightsPremium({ slots, marketSignals }: MarketInsightsPremiumProps) {
  const { activeRoles, trendLabel, dominantTech } = slots;

  // Don't render if all data is empty
  if (activeRoles === 0 && !trendLabel && dominantTech.length === 0) {
    return null;
  }

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-surface-3 rounded-xl p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-wa-text-primary mb-4">
          Market Insights
        </h2>

        {/* Stats row */}
        <div className="grid grid-cols-2 gap-4 mb-4">
          {activeRoles > 0 && (
            <div>
              <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
                Active Roles
              </div>
              <div className="text-wa-text-primary font-medium text-sm">
                {activeRoles.toLocaleString()}
              </div>
            </div>
          )}
          
          {trendLabel && (
            <div>
              <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
                Trend
              </div>
              <div className="text-wa-text-primary font-medium text-sm">
                {trendLabel}
              </div>
            </div>
          )}
        </div>

        {/* Short 1-paragraph summary */}
        {marketSignals && (
          <div className="border-t border-wa-surface-3 pt-4 mb-4">
            <p className="text-wa-text-secondary text-sm leading-relaxed">
              {marketSignals}
            </p>
          </div>
        )}

        {/* Tech stack pills */}
        {dominantTech.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {dominantTech.map((tech, idx) => (
              <span
                key={idx}
                className="px-2 py-1 text-xs rounded-full bg-wa-surface-3 text-wa-text-secondary"
              >
                {tech}
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
