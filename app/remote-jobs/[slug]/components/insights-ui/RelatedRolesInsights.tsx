// app/remote-jobs/[slug]/components/insights-ui/RelatedRolesInsights.tsx

import { RoleRelatedRolesBlock } from "@/lib/programmatic/block-composer/role-related-roles";
import type { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

interface RelatedRolesInsightsProps {
  roleSlug: ProgrammaticRoleSlug;
}

export function RelatedRolesInsights({ roleSlug }: RelatedRolesInsightsProps) {
  return <RoleRelatedRolesBlock roleSlug={roleSlug} />;
}
