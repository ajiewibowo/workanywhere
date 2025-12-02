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
        <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/50 p-6">
          <h2 className="text-xl font-semibold mb-2">Salary Snapshot</h2>
          <p className="text-sm text-muted-foreground">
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
      <div className="rounded-lg border border-gray-200 dark:border-gray-800 bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 p-6">
        <h2 className="text-xl font-semibold mb-3 text-slate-900 dark:text-slate-100">Salary Snapshot</h2>

        {/* Salary range display */}
        <div className="mb-4">
          <div className="text-3xl md:text-4xl font-bold text-slate-900 dark:text-blue-100">
            ${formatSalary(salaryData.min)} – ${formatSalary(salaryData.max)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            per {periodLabel} ({salaryData.currency})
          </div>
        </div>

        {/* Region info */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
            {salaryData.region}
          </span>
          <span className="text-xs text-slate-600 dark:text-slate-400">
            Based on market estimates for remote positions
          </span>
        </div>
      </div>
    </section>
  );
}
