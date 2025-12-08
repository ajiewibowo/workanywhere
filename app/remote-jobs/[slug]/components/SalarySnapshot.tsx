// app/remote-jobs/[slug]/components/SalarySnapshot.tsx

import type { RoleSlotPayload } from "@/lib/programmatic/slots/types";

interface SalarySnapshotProps {
  slots: RoleSlotPayload;
}

export default function SalarySnapshot({ slots }: SalarySnapshotProps) {
  const low = slots.salary?.low ?? null;
  const high = slots.salary?.high ?? null;

  const hasSalary = low !== null && high !== null;

  // Optional extra insights (Phase 31 fallback covers if null)
  const avgSalary = hasSalary ? Math.round((low + high) / 2) : null;
  const trend = (slots.marketFacts as any)?.salaryTrend ?? null; // optional

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-border rounded-xl p-6 shadow-sm flex flex-col gap-4">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-wa-text-primary">
            Salary Snapshot
          </h2>

          {/* Remote badge (always relevant for WA.pro) */}
          <span className="px-2 py-1 text-xs rounded bg-blue-900/30 text-blue-300 border border-blue-700/30">
            Remote-friendly
          </span>
        </div>

        {/* Salary Range */}
        <div className="flex flex-col">
          <span className="text-wa-text-secondary text-sm">Estimated Annual Range</span>

          <div className="text-2xl font-bold mt-1 text-wa-text-primary">
            {hasSalary
              ? `$${low.toLocaleString()} – $${high.toLocaleString()}`
              : "N/A"}
          </div>
        </div>

        {/* Average Income */}
        {avgSalary && (
          <div className="flex flex-col">
            <span className="text-wa-text-secondary text-sm">Average</span>
            <span className="text-wa-text-primary font-medium">
              ${avgSalary.toLocaleString()}
            </span>
          </div>
        )}

        {/* Salary Trend */}
        {trend && (
          <div className="flex items-center gap-2 mt-1">
            <span className="text-wa-text-secondary text-sm">Market Trend</span>

            <span
              className={
                trend > 0
                  ? "text-green-400 text-sm"
                  : "text-red-400 text-sm"
              }
            >
              {trend > 0 ? `↑ Up ${trend}%` : `↓ Down ${Math.abs(trend)}%`}
            </span>
          </div>
        )}

      </div>
    </section>
  );
}
