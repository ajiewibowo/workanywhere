// lib/programmatic/data/role-graph.ts
// Static deterministic role similarity graph for Phase 29

export const ROLE_CLUSTERS: Record<string, string> = {
  "remote-software-engineer": "engineering",
  "remote-frontend-engineer": "engineering",
  "remote-backend-engineer": "engineering",
  "remote-fullstack-engineer": "engineering",
  "remote-devops-engineer": "engineering",

  "remote-data-analyst": "data",
  "remote-data-engineer": "data",

  "remote-product-manager": "product",

  "remote-ux-designer": "design",

  "remote-customer-support": "support",
};

export const CLUSTER_MAP: Record<string, string[]> = {
  engineering: [
    "remote-frontend-engineer",
    "remote-backend-engineer",
    "remote-fullstack-engineer",
    "remote-devops-engineer",
    "remote-software-engineer",
  ],
  data: [
    "remote-data-analyst",
    "remote-data-engineer",
  ],
  product: [
    "remote-product-manager",
    "remote-ux-designer",
  ],
  design: [
    "remote-ux-designer",
    "remote-product-manager",
  ],
  support: [
    "remote-customer-support",
  ],
};

export function getRelatedRoles(slug: string, limit = 5): string[] {
  const cluster = ROLE_CLUSTERS[slug];
  if (!cluster) return [];

  const list = CLUSTER_MAP[cluster]?.filter((s) => s !== slug) ?? [];

  return list.slice(0, limit);
}
