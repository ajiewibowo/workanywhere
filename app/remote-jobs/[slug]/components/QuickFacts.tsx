// app/remote-jobs/[slug]/components/QuickFacts.tsx

import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface QuickFactsProps {
  slots: RoleSlotPayload;
}

export default function QuickFacts({ slots }: QuickFactsProps) {
  const salaryLow = slots.salary?.low;
  const salaryHigh = slots.salary?.high;

  const techStacks = slots.marketFacts?.techStacks || [];
  const hiringCompanies = slots.marketFacts?.hiringCompanies || [];
  const demandYoY = slots.marketFacts?.demandYoY || null;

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
        {(() => {
          const activeRoles = (slots.marketFacts as any)?.activeRoles || (slots.marketFacts as any)?.activeRemoteRoles;
          if (activeRoles === undefined || activeRoles === null) return null;
          
          const displayValue = typeof activeRoles === "number" 
            ? activeRoles.toLocaleString() 
            : String(activeRoles);
          
          return (
            <div>
              <div className="text-wa-text-secondary text-sm mb-1">Active Remote Roles</div>
              <div className="flex items-center gap-2 text-wa-text-primary">
                <span className="font-medium">{displayValue}</span>
                <span className="px-2 py-0.5 text-xs rounded bg-green-900/30 text-green-300">
                  High demand
                </span>
              </div>
            </div>
          );
        })()}

        {/* Market Trend */}
        {demandYoY !== null && (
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

        {/* Tech Stacks */}
        {techStacks.length > 0 && (
          <div>
            <div className="text-wa-text-secondary text-sm mb-2">Core Tech</div>
            <div className="flex flex-wrap gap-2">
              {techStacks.slice(0, 6).map((t) => (
                <span
                  key={t}
                  className="px-2 py-1 rounded bg-wa-surface-3 text-wa-text-primary/80 text-xs border border-wa-border"
                >
                  {t}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Hiring Companies */}
        {hiringCompanies.length > 0 && (
          <div>
            <div className="text-wa-text-secondary text-sm mb-2">Top Hiring Companies</div>
            <ul className="text-wa-text-primary/80 text-sm list-disc ml-4 space-y-1">
              {hiringCompanies.slice(0, 5).map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </div>
        )}

      </div>
    </aside>
  );
}
