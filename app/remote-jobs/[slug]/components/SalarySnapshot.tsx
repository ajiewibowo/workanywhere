// app/remote-jobs/[slug]/components/SalarySnapshot.tsx

import type { PremiumSlots } from "@/lib/programmatic/slots/slot-mapper";

interface SalarySnapshotProps {
  slots: PremiumSlots;
}

export default function SalarySnapshot({ slots }: SalarySnapshotProps) {
  const { low, median, high } = slots.salary;

  // Check if all salary values are null
  const hasAnySalary = low !== null || median !== null || high !== null;

  if (!hasAnySalary) {
    return (
      <section className="w-full">
        <div className="bg-wa-surface-2 border border-wa-border rounded-xl p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-wa-text-primary mb-2">
            Salary Snapshot
          </h2>
          <div className="text-wa-text-secondary text-sm">N/A</div>
        </div>
      </section>
    );
  }

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-border rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-wa-text-primary">
            Salary Snapshot
          </h2>
          <span className="px-2 py-1 text-xs rounded bg-blue-900/30 text-blue-300 border border-blue-700/30">
            Remote-friendly
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {low !== null && (
            <div className="flex flex-col">
              <span className="text-wa-text-secondary text-xs mb-1">Low</span>
              <span className="text-wa-text-primary font-medium">
                ${low.toLocaleString()}
              </span>
            </div>
          )}
          {median !== null && (
            <div className="flex flex-col">
              <span className="text-wa-text-secondary text-xs mb-1">Median</span>
              <span className="text-wa-text-primary font-medium">
                ${median.toLocaleString()}
              </span>
            </div>
          )}
          {high !== null && (
            <div className="flex flex-col">
              <span className="text-wa-text-secondary text-xs mb-1">High</span>
              <span className="text-wa-text-primary font-medium">
                ${high.toLocaleString()}
              </span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
