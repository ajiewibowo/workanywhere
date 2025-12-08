// app/remote-jobs/[slug]/components/MarketInsights.tsx

import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface MarketInsightsProps {
  slots: RoleSlotPayload;
}

export default function MarketInsights({ slots }: MarketInsightsProps) {
  // Ensure marketInsights is always a string
  const marketInsights = typeof slots.marketInsights === "string" 
    ? slots.marketInsights 
    : typeof slots.marketInsights === "object" && slots.marketInsights !== null
    ? JSON.stringify(slots.marketInsights)
    : "";
  
  // Ensure marketSignals is always a string
  const marketSignals = typeof slots.marketSignals === "string" 
    ? slots.marketSignals 
    : typeof slots.marketSignals === "object" && slots.marketSignals !== null
    ? JSON.stringify(slots.marketSignals)
    : "";

  // Extract structured data from marketFacts if available
  const marketFacts = slots.marketFacts;
  const marketTrend = marketFacts?.demandYoY;
  const activeRemoteRoles = (marketFacts as any)?.activeRemoteRoles || (marketFacts as any)?.activeRoles;

  // Kalau semua kosong, ga usah render
  if (!marketInsights && !marketSignals && marketTrend === null && !activeRemoteRoles) {
    return null;
  }

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-border rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-wa-text-primary">
            Market Insights
          </h2>
          <span className="text-xs px-2 py-1 rounded-full bg-wa-surface-3 text-wa-text-secondary border border-wa-border/60">
            Updated automatically
          </span>
        </div>

        {/* Market Trend */}
        {marketTrend !== null && typeof marketTrend === "number" && (
          <div>
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Market Trend
            </div>
            <div className="text-wa-text-primary/90 text-sm font-medium">
              {marketTrend > 0 ? `Up ${marketTrend}%` : `Down ${Math.abs(marketTrend)}%`}
            </div>
          </div>
        )}

        {/* Active Remote Roles */}
        {activeRemoteRoles !== undefined && activeRemoteRoles !== null && (
          <div>
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Active Remote Roles
            </div>
            <div className="text-wa-text-primary/90 text-sm font-medium">
              {typeof activeRemoteRoles === "number" 
                ? activeRemoteRoles.toLocaleString() 
                : String(activeRemoteRoles)}
            </div>
          </div>
        )}

        {/* Market Insights Text */}
        {marketInsights && (
          <div className="mt-2">
            <p className="text-wa-text-secondary leading-relaxed text-sm md:text-base">
              {marketInsights}
            </p>
          </div>
        )}

        {/* Market Signals Text */}
        {marketSignals && (
          <div className="mt-2 border-t border-wa-border/60 pt-4">
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Market Signals
            </div>
            <p className="text-wa-text-primary/90 text-sm leading-relaxed">
              {marketSignals}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
