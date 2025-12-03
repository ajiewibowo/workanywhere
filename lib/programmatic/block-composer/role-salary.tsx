import { getRoleSalary } from "../data/salary-static";

interface RoleSalaryBlockProps {
  roleSlug: string;
}

/**
 * Salary Block v1 - Static salary range display
 * Server component - no client-side logic
 */
export function RoleSalaryBlock({ roleSlug }: RoleSalaryBlockProps) {
  const salaryData = getRoleSalary(roleSlug);

  // Fallback if no salary data available
  if (!salaryData) {
    return (
      <section className="mb-8">
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 sm:p-6 dark:border-slate-700 dark:bg-slate-900/40 dark:shadow-md">
          <h2 className="text-xl font-semibold mb-2 text-slate-900 dark:text-slate-50">Salary Snapshot</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Salary insights coming soon for this role.
          </p>
        </div>
      </section>
    );
  }

  // Format salary numbers with commas
  const formatSalary = (amount: number): string => {
    return amount.toLocaleString("en-US");
  };

  const periodLabel = salaryData.period === "year" ? "year" : "month";

  return (
    <section className="mb-8">
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm p-4 sm:p-6 dark:border-slate-700 dark:bg-slate-900/40 dark:shadow-md">
        <h2 className="text-xl font-semibold mb-3 text-slate-900 dark:text-slate-50">Salary Snapshot</h2>

        {/* Salary range display */}
        <div className="mb-4">
          <div className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-slate-50">
            ${formatSalary(salaryData.min)} – ${formatSalary(salaryData.max)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            per {periodLabel} ({salaryData.currency})
          </div>
        </div>

        {/* Region info */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
            {salaryData.region}
          </span>
          <span className="text-xs text-slate-600 dark:text-slate-300">
            Based on market estimates for remote positions
          </span>
        </div>
      </div>
    </section>
  );
}
