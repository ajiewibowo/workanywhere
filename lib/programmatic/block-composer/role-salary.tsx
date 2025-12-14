import type { RoleSalaryRange } from "../data/salary-static";

interface RoleSalaryBlockProps {
  salary: RoleSalaryRange;
}

/**
 * Salary Block v3 - Unified salary rendering
 * Accepts pre-resolved salary data (static or slot-based)
 * Single source of UI truth for all role pages
 * Server component - no client-side logic
 */
export function RoleSalaryBlock({ salary }: RoleSalaryBlockProps) {
  const rangeLow = salary.min;
  const rangeHigh = salary.max;

  // Guard - require BOTH low and high salary fields
  if (!rangeLow || !rangeHigh) {
    return null;
  }

  // Format salary numbers with commas
  const formatSalary = (amount: number): string => {
    return amount.toLocaleString("en-US");
  };

  // Determine display value - requires both low and high
  const isSinglePoint = rangeLow === rangeHigh;
  const displayValue = isSinglePoint
    ? `$${formatSalary(rangeLow)}`
    : `$${formatSalary(rangeLow)} – $${formatSalary(rangeHigh)}`;
  const subLabel = isSinglePoint
    ? "Typical salary for remote roles"
    : "Based on market estimates for remote positions";

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <h2 className="text-xl font-semibold mb-4 text-wa-primary">Salary Overview</h2>

      {/* Salary range display */}
      <div className="mb-4">
        <div className="text-3xl font-bold text-wa-primary">
          {displayValue}
        </div>
        <div className="text-sm text-wa-muted mt-1">
          per year (USD)
        </div>
      </div>

      {/* Region info */}
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-wa-surface-2 text-wa-secondary border border-wa-subtle">
          Global remote
        </span>
        <span className="text-xs text-wa-muted">
          {subLabel}
        </span>
      </div>
    </section>
  );
}
