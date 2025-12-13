// app/remote-jobs/[slug]/components/insights-ui/MarketInsightsBlock.tsx

import { RoleMarketInsightsBlock } from "@/lib/programmatic/block-composer/role-market-insights";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface MarketInsightsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
  /**
   * Optional metrics from ROLE_INSIGHTS_DATA (normalized)
   */
  metrics?: {
    activeRoles?: number | null;
    jobsLast30d?: number | null;
    trendLabel?: string | null;
    dominantTech?: string[];
  } | null;
}

export function MarketInsightsBlock({ roleSlug, metrics }: MarketInsightsBlockProps) {
  return <RoleMarketInsightsBlock roleSlug={roleSlug} metrics={metrics} />;
}
