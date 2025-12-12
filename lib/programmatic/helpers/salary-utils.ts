// Salary utilities for Phase 37
// Deterministic, server-only, no side effects

export type SalaryRange = {
  min?: number;
  max?: number;
  currency?: string;
};

export function isValidSalaryRange(range?: SalaryRange): boolean {
  if (!range?.min || !range?.max) return false;

  const min = range.min;
  const max = range.max;

  // Hard guards (KISS)
  if (min < 15000) return false;
  if (max > 400000) return false;
  if (max / min > 8) return false;

  return true;
}

/**
 * Precedence rule:
 * - Prefer snapshot salary ONLY if valid
 * - Otherwise fallback to Quick Facts salary
 */
export function resolveSalaryRange({
  snapshot,
  quickFacts,
}: {
  snapshot?: SalaryRange;
  quickFacts?: SalaryRange;
}): SalaryRange | null {
  if (isValidSalaryRange(snapshot)) {
    return snapshot!;
  }

  if (isValidSalaryRange(quickFacts)) {
    return quickFacts!;
  }

  return null;
}
