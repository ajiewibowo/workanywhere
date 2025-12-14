// app/remote-jobs/[slug]/components/insights-ui/SalarySnapshotInsights.tsx

import { RoleSalaryBlock } from "@/lib/programmatic/block-composer/role-salary";
import type { RoleInsightsData } from "@/lib/roles/get-role-insights-data";

interface SalarySnapshotInsightsProps {
  insights: RoleInsightsData;
}

export function SalarySnapshotInsights({ insights }: SalarySnapshotInsightsProps) {
  // Transform RoleInsightsData salary to RoleSalaryRange format
  if (!insights.salary.low || !insights.salary.high) {
    return null;
  }

  const salaryData = {
    min: insights.salary.low,
    max: insights.salary.high,
    currency: "USD" as const,
    period: "year" as const,
    region: "Global remote",
  };

  return <RoleSalaryBlock salary={salaryData} />;
}
