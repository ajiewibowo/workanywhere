import type { RoleInsightsData } from "@/lib/roles/get-role-insights-data";
import type { ProgrammaticRoleSlug } from "../types";
import { getRoleSalary } from "../data/salary-static";
import { rolesConfig } from "../data/roles.config";
import { normalizeRoleSlug } from "../utils/normalize-role-slug";

interface RoleSalaryBlockProps {
  insights?: RoleInsightsData;
  roleSlug?: ProgrammaticRoleSlug;
}

/**
 * Salary Block v2 - Uses insights.salary (same source as Quick Facts)
 * Supports both new (insights) and legacy (roleSlug) modes
 * Server component - no client-side logic
 */
export function RoleSalaryBlock({ insights, roleSlug }: RoleSalaryBlockProps) {
  let rangeLow: number | null = null;
  let rangeHigh: number | null = null;
  let debugSlug = "";

  // NEW MODE: Use insights.salary (preferred)
  if (insights) {
    rangeLow = insights.salary?.low ?? null;
    rangeHigh = insights.salary?.high ?? null;
    debugSlug = insights.slug;
  }
  // LEGACY MODE: Fallback to static data (for old templates)
  else if (roleSlug) {
    const normalizedSlug = normalizeRoleSlug(roleSlug);
    const salaryData = getRoleSalary(normalizedSlug);
    const config = rolesConfig[normalizedSlug];

    rangeLow = salaryData?.min ?? config?.salary_range?.min ?? null;
    rangeHigh = salaryData?.max ?? config?.salary_range?.max ?? null;
    debugSlug = normalizedSlug;
  }

  // Fallback if no salary data available
  if (!rangeLow || !rangeHigh) {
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

  const isSinglePoint = rangeLow === rangeHigh;

  const displayValue = isSinglePoint
    ? `$${formatSalary(rangeLow)}`
    : `$${formatSalary(rangeLow)} – $${formatSalary(rangeHigh)}`;

  const subLabel = isSinglePoint
    ? "Typical salary for remote roles"
    : "Based on market estimates for remote positions";

  console.log("[DEBUG_SNAPSHOT_SALARY]", debugSlug, {
    low: rangeLow,
    high: rangeHigh,
    isSinglePoint,
  });

  return (
    <section className="rounded-2xl bg-wa-surface-1 border border-wa-subtle shadow-sm p-4 sm:p-6 transition-all duration-200">
      <h2 className="text-xl font-semibold mb-4 text-wa-primary">Salary Snapshot</h2>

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
