import { getRoleSalary } from "../data/salary-static";
import { rolesConfig } from "../data/roles.config";
import { normalizeRoleSlug } from "../utils/normalize-role-slug";
import { ProgrammaticRoleSlug } from "../types";

interface RoleSalaryBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

/**
 * Salary Block v1 - Static salary range display
 * Server component - no client-side logic
 */
export function RoleSalaryBlock({ roleSlug }: RoleSalaryBlockProps) {
  const normalizedSlug = normalizeRoleSlug(roleSlug);
  const salaryData = getRoleSalary(normalizedSlug);
  const config = rolesConfig[normalizedSlug];

  // Fallback to rolesConfig if salary-static doesn't have data
  const salaryRange =
    salaryData ??
    (config?.salary_range
      ? {
          min: config.salary_range.min,
          max: config.salary_range.max,
          currency: config.salary_range.currency,
          period: "year" as const,
          region: "Global remote",
        }
      : null);

  // Fallback if no salary data available
  if (!salaryRange) {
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

  const periodLabel = salaryRange.period === "year" ? "year" : "month";

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <h2 className="text-xl font-semibold mb-4 text-wa-primary">Salary Snapshot</h2>

      {/* Salary range display */}
      <div className="mb-4">
        <div className="text-3xl font-bold text-wa-primary">
          ${formatSalary(salaryRange.min)} – ${formatSalary(salaryRange.max)}
        </div>
        <div className="text-sm text-wa-muted mt-1">
          per {periodLabel} ({salaryRange.currency})
        </div>
      </div>

      {/* Region info */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle">
          {salaryRange.region}
        </span>
        <span className="text-xs text-wa-muted">
          Based on market estimates for remote positions
        </span>
      </div>
    </section>
  );
}
