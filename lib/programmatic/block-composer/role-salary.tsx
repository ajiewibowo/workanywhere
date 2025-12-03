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
        <div className="rounded-2xl border border-subtle bg-card dark:bg-card shadow-sm p-4 sm:p-6 dark:shadow-md">
          <h2 className="text-xl font-semibold mb-4">Salary Snapshot</h2>
          <p className="body-sm text-muted">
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
      <div className="rounded-2xl border border-subtle bg-card dark:bg-card shadow-sm p-4 sm:p-6 dark:shadow-md">
        <h2 className="text-xl font-semibold mb-4">Salary Snapshot</h2>

        {/* Salary range display */}
        <div className="mb-4">
          <div className="h2">
            ${formatSalary(salaryData.min)} – ${formatSalary(salaryData.max)}
          </div>
          <div className="body-sm text-muted mt-1">
            per {periodLabel} ({salaryData.currency})
          </div>
        </div>

        {/* Region info */}
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
            {salaryData.region}
          </span>
          <span className="body-xs text-muted">
            Based on market estimates for remote positions
          </span>
        </div>
      </div>
    </section>
  );
}
