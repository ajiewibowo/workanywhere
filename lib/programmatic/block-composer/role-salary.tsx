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
      <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
        <h2 className="text-xl font-semibold mb-4 text-wa-primary">Salary Snapshot</h2>
        <p className="text-sm text-wa-muted">
          Salary insights coming soon for this role.
        </p>
      </section>
    );
  }

  // Format salary numbers with commas
  const formatSalary = (amount: number): string => {
    return amount.toLocaleString("en-US");
  };

  const periodLabel = salaryData.period === "year" ? "year" : "month";

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <h2 className="text-xl font-semibold mb-4 text-wa-primary">Salary Snapshot</h2>

      {/* Salary range display */}
      <div className="mb-4">
        <div className="text-3xl font-bold text-wa-primary">
          ${formatSalary(salaryData.min)} – ${formatSalary(salaryData.max)}
        </div>
        <div className="text-sm text-wa-muted mt-1">
          per {periodLabel} ({salaryData.currency})
        </div>
      </div>

      {/* Region info */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle">
          {salaryData.region}
        </span>
        <span className="text-xs text-wa-muted">
          Based on market estimates for remote positions
        </span>
      </div>
    </section>
  );
}
