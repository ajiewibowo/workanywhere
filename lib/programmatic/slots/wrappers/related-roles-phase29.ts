// lib/programmatic/slots/wrappers/related-roles-phase29.ts

import { buildRelatedRolesBlock } from "@/lib/programmatic/enrichment/phase29-related-roles";
import { getRelatedRoles } from "@/lib/programmatic/data/role-graph";

export async function runPhase29RelatedRoles(roleSlug: string): Promise<string[]> {
  // Get related roles from role graph
  const relatedRoles = getRelatedRoles(roleSlug);

  // Return array of role slugs
  return relatedRoles || [];
}
