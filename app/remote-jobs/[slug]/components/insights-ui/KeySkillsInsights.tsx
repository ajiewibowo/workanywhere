// app/remote-jobs/[slug]/components/insights-ui/KeySkillsInsights.tsx

import { RoleSkillsBlock } from "@/lib/programmatic/block-composer/role-skills";
import type { ProgrammaticRoleConfig } from "@/lib/programmatic/types";

interface KeySkillsInsightsProps {
  config: ProgrammaticRoleConfig;
}

export function KeySkillsInsights({ config }: KeySkillsInsightsProps) {
  return <RoleSkillsBlock roleSlug={config.slug} />;
}
