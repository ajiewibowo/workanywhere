// lib/programmatic/graph/role-graph-schema.ts

/**
 * Knowledge Graph v2 — Schema Definitions
 *
 * Digunakan oleh:
 *  - role-graph-builder (generator utama)
 *  - role-graph-store (load/save JSON)
 *  - role-similarity engine
 *  - RoleTemplate (untuk related roles section)
 *
 * Desain:
 * - adjacency list simple
 * - cepat di-load (<1ms untuk 300 nodes)
 * - predictable & idempotent
 */

/**
 * Satu edge dalam role graph:
 * - slug: role lain yang relevan
 * - score: nilai similarity (0–1)
 * - reason: optional (debugging / insight)
 */
export interface RelatedRole {
  slug: string;
  score: number;
  reason?: string;
}

/**
 * Satu node role:
 * - slug utama
 * - daftar related roles yang sudah disortir score descending
 */
export interface RoleGraphNode {
  slug: string;
  related: RelatedRole[];
}

/**
 * Graph keseluruhan:
 * Representasi adjacency list — paling ringan dan fleksibel.
 */
export type RoleGraph = Record<string, RoleGraphNode>;

/**
 * Status ringkas untuk QA/diagnostic:
 * - apakah role punya related roles?
 * - berapa jumlahnya?
 */
export interface RoleGraphStatus {
  slug: string;
  relatedCount: number;
  ok: boolean;
}

/**
 * Utility untuk membuat node kosong ketika memulai build.
 */
export function createEmptyGraphNode(slug: string): RoleGraphNode {
  return {
    slug,
    related: [],
  };
}
