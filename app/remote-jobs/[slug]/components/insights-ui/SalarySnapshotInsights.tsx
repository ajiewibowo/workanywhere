// app/remote-jobs/[slug]/components/insights-ui/SalarySnapshotInsights.tsx

import { RoleSalaryBlock } from "@/lib/programmatic/block-composer/role-salary";
import type { RoleInsightsData } from "@/lib/roles/get-role-insights-data";

interface SalarySnapshotInsightsProps {
  insights: RoleInsightsData;
}

export function SalarySnapshotInsights({ insights }: SalarySnapshotInsightsProps) {
  return <RoleSalaryBlock insights={insights} />;
}
