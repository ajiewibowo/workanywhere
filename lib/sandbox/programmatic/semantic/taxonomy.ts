/**
 * Semantic Taxonomy Foundation (Phase 3A - Sandbox)
 * 
 * Defines a small but extensible semantic taxonomy for programmatic SEO.
 * Each node represents a semantic entity that can be used to generate landing pages.
 */

export type SemanticNodeType = "skill" | "role" | "stack" | "industry" | "seniority";

export interface SemanticNode {
  id: string;
  slug: string;
  type: SemanticNodeType;
  parents: string[]; // Array of parent node IDs
  children: string[]; // Array of child node IDs
  related: string[]; // Array of related node IDs
  popularity_score: number; // 0-1 range
  job_presence: number; // Estimated number of jobs mentioning this entity
}

/**
 * Small static taxonomy for Phase 3A sandbox
 * This is a minimal example that can be extended in later phases
 */
const TAXONOMY_NODES: SemanticNode[] = [
  // Skills
  {
    id: "skill-react",
    slug: "react",
    type: "skill",
    parents: ["stack-frontend"],
    children: [],
    related: ["skill-typescript", "skill-nextjs", "role-frontend-developer"],
    popularity_score: 0.95,
    job_presence: 8500,
  },
  {
    id: "skill-typescript",
    slug: "typescript",
    type: "skill",
    parents: ["stack-frontend", "stack-backend"],
    children: [],
    related: ["skill-react", "skill-nodejs", "role-frontend-developer", "role-backend-developer"],
    popularity_score: 0.88,
    job_presence: 7200,
  },
  
  // Roles
  {
    id: "role-frontend-developer",
    slug: "frontend-developer",
    type: "role",
    parents: ["industry-tech"],
    children: [],
    related: ["skill-react", "skill-typescript", "stack-frontend", "seniority-mid-level"],
    popularity_score: 0.92,
    job_presence: 12000,
  },
  {
    id: "role-product-manager",
    slug: "product-manager",
    type: "role",
    parents: ["industry-tech"],
    children: [],
    related: ["seniority-mid-level", "seniority-senior", "industry-tech"],
    popularity_score: 0.85,
    job_presence: 6500,
  },
  
  // Stacks
  {
    id: "stack-frontend",
    slug: "frontend",
    type: "stack",
    parents: [],
    children: ["skill-react", "skill-typescript"],
    related: ["role-frontend-developer"],
    popularity_score: 0.90,
    job_presence: 15000,
  },
  
  // Industries
  {
    id: "industry-tech",
    slug: "tech",
    type: "industry",
    parents: [],
    children: ["role-frontend-developer", "role-product-manager"],
    related: [],
    popularity_score: 0.98,
    job_presence: 50000,
  },
  
  // Seniority
  {
    id: "seniority-mid-level",
    slug: "mid-level",
    type: "seniority",
    parents: [],
    children: [],
    related: ["seniority-junior", "seniority-senior"],
    popularity_score: 0.75,
    job_presence: 25000,
  },
  {
    id: "seniority-senior",
    slug: "senior",
    type: "seniority",
    parents: [],
    children: [],
    related: ["seniority-mid-level"],
    popularity_score: 0.70,
    job_presence: 18000,
  },
];

/**
 * Get a semantic node by its slug
 * Returns null if not found
 */
export function getNodeBySlug(slug: string): SemanticNode | null {
  return TAXONOMY_NODES.find((node) => node.slug === slug) || null;
}

/**
 * Get a semantic node by its ID
 * Returns null if not found
 */
export function getNodeById(id: string): SemanticNode | null {
  return TAXONOMY_NODES.find((node) => node.id === id) || null;
}

/**
 * Get all nodes of a specific type
 */
export function getNodesByType(type: SemanticNodeType): SemanticNode[] {
  return TAXONOMY_NODES.filter((node) => node.type === type);
}

/**
 * Get all related nodes for a given node slug
 * Returns empty array if node not found
 */
export function getRelatedNodes(slug: string): SemanticNode[] {
  const node = getNodeBySlug(slug);
  if (!node) {
    return [];
  }
  
  return node.related
    .map((id) => getNodeById(id))
    .filter((n): n is SemanticNode => n !== null);
}

/**
 * Get all parent nodes for a given node slug
 * Returns empty array if node not found
 */
export function getParentNodes(slug: string): SemanticNode[] {
  const node = getNodeBySlug(slug);
  if (!node) {
    return [];
  }
  
  return node.parents
    .map((id) => getNodeById(id))
    .filter((n): n is SemanticNode => n !== null);
}

/**
 * Get all child nodes for a given node slug
 * Returns empty array if node not found
 */
export function getChildNodes(slug: string): SemanticNode[] {
  const node = getNodeBySlug(slug);
  if (!node) {
    return [];
  }
  
  return node.children
    .map((id) => getNodeById(id))
    .filter((n): n is SemanticNode => n !== null);
}

/**
 * Get all taxonomy nodes
 * Useful for debugging and listing
 */
export function getAllNodes(): SemanticNode[] {
  return TAXONOMY_NODES;
}

