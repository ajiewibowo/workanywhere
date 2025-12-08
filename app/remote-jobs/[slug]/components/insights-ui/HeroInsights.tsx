// app/remote-jobs/[slug]/components/insights-ui/HeroInsights.tsx

import { RoleOverviewBlock } from "@/lib/programmatic/block-composer/role-overview";
import type { ProgrammaticRoleConfig } from "@/lib/programmatic/types";

interface HeroInsightsProps {
  config: ProgrammaticRoleConfig;
}

export function HeroInsights({ config }: HeroInsightsProps) {
  return <RoleOverviewBlock config={config} />;
}
