// lib/programmatic/graph/role-graph-builder.ts

/**
 * Knowledge Graph v2 — Graph Builder
 *
 * Tugas:
 * - membangun adjacency list untuk semua roles (full graph)
 * - membangun node untuk 1 role (partial regen)
 * - menyediakan helper getRelatedRoles() untuk RoleTemplate / loader
 */

import {
  RoleGraph,
  RoleGraphNode,
  RelatedRole,
  createEmptyGraphNode,
} from "@/lib/programmatic/graph/role-graph-schema";
import {
  loadRoleGraph,
  saveRoleGraph,
  getGraphNode,
} from "@/lib/programmatic/graph/role-graph-store";
import { hybridRoleSimilarity } from "@/lib/programmatic/graph/role-similarity";
import { getAllRoles } from "@/lib/programmatic/role-factory/RoleFactory";

export interface BuildRoleGraphOptions {
  /**
   * Minimal jumlah related roles per node.
   * Default: 3
   */
  minRelated?: number;

  /**
   * Maksimal jumlah related roles per node.
   * Default: 8
   */
  maxRelated?: number;

  /**
   * Threshold minimal score untuk dianggap relevan.
   * Default: 0.25
   */
  scoreThreshold?: number;
}

/**
 * Bangun adjacency list untuk semua roles.
 * Idempotent: overwrite role-graph.json.
 */
export async function buildRoleGraph(
  options: BuildRoleGraphOptions = {},
): Promise<RoleGraph> {
  const minRelated = options.minRelated ?? 3;
  const maxRelated = options.maxRelated ?? 8;
  const scoreThreshold = options.scoreThreshold ?? 0.25;

  const roles = getAllRoles();
  const graph: RoleGraph = {};

  console.log(
    `[RoleGraphBuilder] Building graph for ${roles.length} roles (minRelated=${minRelated}, maxRelated=${maxRelated}, threshold=${scoreThreshold})`,
  );

  for (const source of roles) {
    const node = await buildGraphForRoleInternal(source.slug, {
      minRelated,
      maxRelated,
      scoreThreshold,
      allRoles: roles.map((r) => r.slug),
    });

    graph[source.slug] = node;
  }

  saveRoleGraph(graph);

  console.log(
    `[RoleGraphBuilder] Graph build complete. nodes=${Object.keys(graph).length}`,
  );

  return graph;
}

interface BuildGraphForRoleInternalOptions {
  minRelated: number;
  maxRelated: number;
  scoreThreshold: number;
  allRoles: string[];
}

/**
 * Internal builder untuk 1 role.
 */
async function buildGraphForRoleInternal(
  slug: string,
  options: BuildGraphForRoleInternalOptions,
): Promise<RoleGraphNode> {
  const { minRelated, maxRelated, scoreThreshold, allRoles } = options;

  const node = createEmptyGraphNode(slug);
  const related: RelatedRole[] = [];

  for (const otherSlug of allRoles) {
    if (otherSlug === slug) continue;

    const score = hybridRoleSimilarity(slug, otherSlug);
    if (score <= 0) continue;

    // Jangan push dulu kalau di bawah threshold;
    // tapi tetap simpan di kandidat untuk fallback.
    related.push({
      slug: otherSlug,
      score,
    });
  }

  // Sort descending by score
  related.sort((a, b) => b.score - a.score);

  // Filter berdasarkan threshold
  let filtered = related.filter((r) => r.score >= scoreThreshold);

  // Fallback: jika kurang dari minRelated, tetap ambil top minRelated
  if (filtered.length < minRelated) {
    filtered = related.slice(0, Math.min(minRelated, related.length));
  }

  // Potong ke maxRelated
  const finalRelated = filtered.slice(0, maxRelated);

  return {
    slug,
    related: finalRelated,
  };
}

/**
 * Build / rebuild graph node untuk 1 role saja.
 * Berguna untuk debugging atau partial regeneration.
 */
export async function buildGraphForRole(
  slug: string,
  options: Partial<BuildRoleGraphOptions> = {},
): Promise<RoleGraphNode | null> {
  const roles = getAllRoles();
  const allSlugs = roles.map((r) => r.slug);
  const minRelated = options.minRelated ?? 3;
  const maxRelated = options.maxRelated ?? 8;
  const scoreThreshold = options.scoreThreshold ?? 0.25;

  if (!allSlugs.includes(slug)) {
    console.warn(
      `[RoleGraphBuilder] Cannot build graph for "${slug}" – slug not found in RoleFactory.`,
    );
    return null;
  }

  const node = await buildGraphForRoleInternal(slug, {
    minRelated,
    maxRelated,
    scoreThreshold,
    allRoles: allSlugs,
  });

  const graph = loadRoleGraph();
  graph[slug] = node;
  saveRoleGraph(graph);

  console.log(
    `[RoleGraphBuilder] Rebuilt graph node for "${slug}". related=${node.related.length}`,
  );

  return node;
}

/**
 * Helper untuk mengambil related roles dari graph untuk konsumsi RoleTemplate.
 * Jika node belum ada, return [].
 */
export function getRelatedRoles(
  slug: string,
  limit = 5,
): RelatedRole[] {
  const node =
    getGraphNode(slug) ??
    // fallback: load full graph dan cek langsung
    loadRoleGraph()[slug];

  if (!node) return [];

  return node.related.slice(0, limit);
}
