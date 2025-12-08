// app/remote-jobs/[slug]/components/insights-ui/MarketInsightsBlock.tsx

import { RoleMarketInsightsBlock } from "@/lib/programmatic/block-composer/role-market-insights";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface MarketInsightsBlockProps {
  roleSlug: ProgrammaticRoleSlug;
}

export function MarketInsightsBlock({ roleSlug }: MarketInsightsBlockProps) {
  return <RoleMarketInsightsBlock roleSlug={roleSlug} />;
}
