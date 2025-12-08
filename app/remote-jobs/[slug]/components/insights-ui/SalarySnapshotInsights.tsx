// app/remote-jobs/[slug]/components/insights-ui/SalarySnapshotInsights.tsx

import { RoleSalaryBlock } from "@/lib/programmatic/block-composer/role-salary";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface SalarySnapshotInsightsProps {
  roleSlug: ProgrammaticRoleSlug;
}

export function SalarySnapshotInsights({ roleSlug }: SalarySnapshotInsightsProps) {
  return <RoleSalaryBlock roleSlug={roleSlug} />;
}
