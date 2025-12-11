export type RoleValidationResult = {
  status: "READY" | "PARTIAL" | "INVALID";
  missing: string[];
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function validateRoleData(enriched: any, canonical: any): RoleValidationResult {
  const missing: string[] = [];

  if (!enriched?.overview && !canonical?.overview) missing.push("overview");
  if (!enriched?.skills?.length && !canonical?.skills?.length) missing.push("skills");

  // Salary is valid if either min or max exists (can come from metrics fallback)
  const hasSalary =
    enriched?.salary?.min ||
    enriched?.salary?.max ||
    canonical?.salary?.min ||
    canonical?.salary?.max;
  if (!hasSalary) missing.push("salary");

  if (!enriched?.signals?.length && !canonical?.signals?.length) missing.push("signals");
  if (!enriched?.quickfacts && !canonical?.quickfacts) missing.push("quickfacts");

  if (missing.length === 0) return { status: "READY", missing };
  if (missing.length <= 2) return { status: "PARTIAL", missing };
  return { status: "INVALID", missing };
}
