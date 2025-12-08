// app/remote-jobs/[slug]/components/MarketInsights.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface MarketInsightsProps {
  slots: PremiumSlots;
}

export default function MarketInsights({ slots }: MarketInsightsProps) {
  const raw = slots.marketInsights as any;

  // Trend: support new + old shape
  const trend: "up" | "down" | "stable" =
    raw?.trend === "up" || raw?.trend === "down"
      ? raw.trend
      : raw?.trendLabel === "up"
      ? "up"
      : raw?.trendLabel === "down"
      ? "down"
      : "stable";

  // Roles: support activeRoles / roles
  const roles: number =
    typeof raw?.roles === "number"
      ? raw.roles
      : typeof raw?.activeRoles === "number"
      ? raw.activeRoles
      : 0;

  // Velocity / demand level
  const velocity: string | null =
    typeof raw?.velocity === "string"
      ? raw.velocity
      : typeof raw?.demandLevel === "string"
      ? raw.demandLevel
      : null;

  const marketSignals = slots.marketSignals;

  // Don't render if all data is empty
  if (trend === null && velocity === null && roles === null && !marketSignals) {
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
        {trend !== null && (
          <div>
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Market Trend
            </div>
            <div className="text-wa-text-primary/90 text-sm font-medium">
              {typeof trend === "number" 
                ? (trend > 0 ? `Up ${trend}%` : `Down ${Math.abs(trend)}%`)
                : String(trend)}
            </div>
          </div>
        )}

        {/* Velocity */}
        {velocity !== null && (
          <div>
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Velocity
            </div>
            <div className="text-wa-text-primary/90 text-sm font-medium">
              {velocity ? String(velocity) : "No data"}
            </div>
          </div>
        )}

        {/* Active Remote Roles */}
        {roles !== null && (
          <div>
            <div className="text-wa-text-secondary text-xs mb-1 uppercase tracking-wide">
              Active Remote Roles
            </div>
            <div className="text-wa-text-primary/90 text-sm font-medium">
              {typeof roles === "number" 
                ? roles.toLocaleString() 
                : String(roles)}
            </div>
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
