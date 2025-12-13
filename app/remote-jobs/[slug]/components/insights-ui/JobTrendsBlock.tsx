// app/remote-jobs/[slug]/components/insights-ui/JobTrendsBlock.tsx

import { RoleJobTrendBlock } from "@/lib/programmatic/block-composer/role-job-trend";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface JobTrendsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
  /**
   * Optional metrics from ROLE_INSIGHTS_DATA (normalized)
   */
  metrics?: {
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    trendLabel?: string | null;
  } | null;
}

export function JobTrendsBlock({ roleSlug, metrics }: JobTrendsBlockProps) {
  return <RoleJobTrendBlock roleSlug={roleSlug} metrics={metrics} />;
}
