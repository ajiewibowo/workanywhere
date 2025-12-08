// app/remote-jobs/[slug]/components/QuickFacts.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface QuickFactsProps {
  slots: PremiumSlots;
}

export default function QuickFacts({ slots }: QuickFactsProps) {
  const salaryLow = slots.salary?.low;
  const salaryHigh = slots.salary?.high;
  const mi = slots.marketInsights as any;

  // Demand YoY: support new + old shape
  const demandYoY =
    mi?.trend ??
    mi?.trendLabel ??
    "stable";

  // Active roles: support roles / activeRoles
  const activeRoles: number =
    typeof mi?.roles === "number"
      ? mi.roles
      : typeof mi?.activeRoles === "number"
      ? mi.activeRoles
      : 0;

  return (
    <aside className="w-full lg:w-80">
      <div className="bg-wa-surface-2 rounded-xl border border-wa-border p-6 flex flex-col gap-6 shadow-sm">

        {/* Salary Range */}
        <div>
          <div className="text-wa-text-secondary text-sm mb-1">Salary Range</div>
          <div className="text-xl font-semibold text-wa-text-primary">
            {salaryLow && salaryHigh
              ? `$${salaryLow.toLocaleString()} – $${salaryHigh.toLocaleString()}`
              : "N/A"}
          </div>
        </div>

        {/* Active Remote Roles - Optional field */}
        {activeRoles !== null && activeRoles !== undefined && (
          <div>
            <div className="text-wa-text-secondary text-sm mb-1">Active Remote Roles</div>
            <div className="flex items-center gap-2 text-wa-text-primary">
              <span className="font-medium">
                {typeof activeRoles === "number" 
                  ? activeRoles.toLocaleString() 
                  : String(activeRoles)}
              </span>
              <span className="px-2 py-0.5 text-xs rounded bg-green-900/30 text-green-300">
                High demand
              </span>
            </div>
          </div>
        )}

        {/* Market Trend */}
        {demandYoY !== null && typeof demandYoY === "number" && (
          <div>
            <div className="text-wa-text-secondary text-sm mb-1">Market Trend</div>
            <div className="text-wa-text-primary flex items-center gap-2">
              <span className="font-medium">
                {demandYoY > 0 ? `Up ${demandYoY}%` : `Down ${Math.abs(demandYoY)}%`}
              </span>
              {demandYoY > 0 ? (
                <span className="px-2 py-0.5 text-xs rounded bg-green-900/30 text-green-300">
                  Trending Up
                </span>
              ) : (
                <span className="px-2 py-0.5 text-xs rounded bg-red-900/30 text-red-300">
                  Trending Down
                </span>
              )}
            </div>
          </div>
        )}

      </div>
    </aside>
  );
}
