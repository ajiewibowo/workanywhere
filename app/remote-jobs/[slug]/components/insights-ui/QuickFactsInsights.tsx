// app/remote-jobs/[slug]/components/insights-ui/QuickFactsInsights.tsx

import { RoleQuickFactsBlock } from "@/lib/programmatic/block-composer/role-quick-facts";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface QuickFactsInsightsProps {
  roleSlug: ProgrammaticRoleSlug;
}

export function QuickFactsInsights({ roleSlug }: QuickFactsInsightsProps) {
  return <RoleQuickFactsBlock roleSlug={roleSlug} />;
}
