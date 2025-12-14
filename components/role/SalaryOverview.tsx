// components/role/SalaryOverview.tsx

interface Role {
  slots?: {
    salary?: {
      low?: number | null;
      high?: number | null;
      median?: number | null;
    } | null;
  } | null;
  salary_overview?: {
    low?: number | null;
    high?: number | null;
    median?: number | null;
  } | null;
}

interface SalaryOverviewProps {
  role: Role;
}

export function SalaryOverview({ role }: SalaryOverviewProps) {
  // ✅ FIX: Use role.slots?.salary with fallback to role.salary_overview for backward compatibility
  const salary = role.slots?.salary ?? role.salary_overview ?? null;
  
  if (!salary) return null;

  const { low, high, median } = salary;

  // Check if all salary values are null
  const hasAnySalary = low !== null || median !== null || high !== null;

  if (!hasAnySalary) {
    return null;
  }

  return (
    <section className="w-full">
      <div className="bg-wa-surface-2 border border-wa-border rounded-xl p-6 shadow-sm flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-wa-text-primary">
            Salary Overview
          </h2>
          <span className="px-2 py-1 text-xs rounded bg-blue-900/30 text-blue-300 border border-blue-700/30">
            Remote-friendly
          </span>
        </div>

        <div className="grid grid-cols-3 gap-4">
          {low !== null && low !== undefined && (
            <div className="flex flex-col">
              <span className="text-wa-text-secondary text-xs mb-1">Low</span>
              <span className="text-wa-text-primary font-medium">
                ${low.toLocaleString()}
              </span>
            </div>
          )}
          {median !== null && median !== undefined && (
            <div className="flex flex-col">
              <span className="text-wa-text-secondary text-xs mb-1">Median</span>
              <span className="text-wa-text-primary font-medium">
                ${median.toLocaleString()}
              </span>
            </div>
          )}
          {high !== null && high !== undefined && (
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
