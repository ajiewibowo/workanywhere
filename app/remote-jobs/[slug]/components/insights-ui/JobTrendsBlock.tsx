// app/remote-jobs/[slug]/components/insights-ui/JobTrendsBlock.tsx

import { RoleJobTrendBlock } from "@/lib/programmatic/block-composer/role-job-trend";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface JobTrendsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

export function JobTrendsBlock({ roleSlug }: JobTrendsBlockProps) {
  return <RoleJobTrendBlock roleSlug={roleSlug} />;
}
