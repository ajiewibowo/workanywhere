import type { ProgrammaticRoleSlug } from "../types";
import { getRoleSalary } from "../data/salary-static";
import { rolesConfig } from "../data/roles.config";
import { normalizeRoleSlug } from "../utils/normalize-role-slug";
import { resolveSalaryRange } from "../helpers/salary-utils";

// Phase 36: Support both RoleInsightsData types (lib/roles and lib/programmatic/data)
type FlexibleSalary = {
  low?: number | null;
  high?: number | null;
  min?: number | null;
  max?: number | null;
  median?: number | null;
};

interface RoleSalaryBlockProps {
  insights?: {
    salary?: FlexibleSalary;
    slug?: string;
    quickFactsList?: Array<{ id: string; value?: string }>;
  };
  roleSlug?: ProgrammaticRoleSlug;
}

/**
 * Salary Block v2 - Uses insights.salary (same source as Quick Facts)
 * Phase 37: Deterministic precedence with validation
 * Supports both new (insights) and legacy (roleSlug) modes
 * Server component - no client-side logic
 */
export function RoleSalaryBlock({ insights, roleSlug }: RoleSalaryBlockProps) {
  let rangeLow: number | null = null;
  let rangeHigh: number | null = null;
  let debugSlug = "";

  // NEW MODE: Use insights.salary (preferred)
  if (insights) {
    debugSlug = insights.slug ?? "";

    // Phase 37: Extract snapshot salary
    const snapshotSalary = {
      min: insights.salary?.low ?? insights.salary?.min ?? undefined,
      max: insights.salary?.high ?? insights.salary?.max ?? undefined,
    };

    // Phase 37: Extract Quick Facts salary
    let quickFactsSalary = { min: undefined as number | undefined, max: undefined as number | undefined };
    if (insights?.quickFactsList) {
      const salaryFact = insights.quickFactsList.find(f => f.id === "salaryRange");
      if (salaryFact?.value) {
        const match = salaryFact.value.match(/\$?([\d,]+)\s?[–-]\s?\$?([\d,]+)/);
        if (match) {
          quickFactsSalary = {
            min: parseInt(match[1].replace(/,/g, ""), 10),
            max: parseInt(match[2].replace(/,/g, ""), 10),
          };
        }
      }
    }

    // 🔒 Phase 37 precedence lock: snapshot → quick facts → null
    const resolvedSalary = resolveSalaryRange({
      snapshot: snapshotSalary,
      quickFacts: quickFactsSalary,
    });

    if (resolvedSalary) {
      rangeLow = resolvedSalary.min ?? null;
      rangeHigh = resolvedSalary.max ?? null;
    }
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

  // Phase 37: Guard - require at least ONE salary field
  const hasAnySalary = rangeLow != null || rangeHigh != null || insights?.salary?.median != null;

  if (!hasAnySalary) {
    console.warn('[SALARY_OVERVIEW_SKIPPED]', debugSlug, insights?.salary);
    return null;
  }

  // Format salary numbers with commas
  const formatSalary = (amount: number): string => {
    return amount.toLocaleString("en-US");
  };

  // Determine display value based on available data
  let displayValue: string | null = null;
  let subLabel = "Based on market estimates for remote positions";

  if (rangeLow != null && rangeHigh != null) {
    const isSinglePoint = rangeLow === rangeHigh;
    displayValue = isSinglePoint
      ? `$${formatSalary(rangeLow)}`
      : `$${formatSalary(rangeLow)} – $${formatSalary(rangeHigh)}`;
    subLabel = isSinglePoint
      ? "Typical salary for remote roles"
      : "Based on market estimates for remote positions";
  } else if (insights?.salary?.median != null) {
    displayValue = `$${formatSalary(insights.salary.median)}`;
    subLabel = "Median salary for remote roles";
  } else if (rangeHigh != null) {
    displayValue = `Up to $${formatSalary(rangeHigh)}`;
    subLabel = "Maximum salary estimate";
  } else if (rangeLow != null) {
    displayValue = `From $${formatSalary(rangeLow)}`;
    subLabel = "Minimum salary estimate";
  }

  if (!displayValue) {
    console.warn('[SALARY_OVERVIEW_SKIPPED]', debugSlug, insights?.salary);
    return null;
  }

  console.log("[DEBUG_SNAPSHOT_SALARY]", debugSlug, {
    low: rangeLow,
    high: rangeHigh,
    median: insights?.salary?.median,
    displayValue,
  });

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
