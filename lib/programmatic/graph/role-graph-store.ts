// lib/programmatic/graph/role-graph-store.ts

/**
 * Knowledge Graph v2 — Store Layer
 *
 * Tugas:
 * - load graph dari JSON (role-graph.json)
 * - save graph ke JSON (idempotent)
 * - helper get/set/upsert node
 * - helper QA untuk graph completeness
 */

import fs from "node:fs";
import path from "node:path";

import {
  RoleGraph,
  RoleGraphNode,
  RoleGraphStatus,
} from "@/lib/programmatic/graph/role-graph-schema";

import { getAllRoles } from "@/lib/programmatic/role-factory/RoleFactory";

const GRAPH_PATH = path.join(
  process.cwd(),
  "lib/programmatic/data/role-graph.json",
);

/**
 * Load graph dari disk.
 * Jika file belum ada atau kosong → return {}.
 */
export function loadRoleGraph(): RoleGraph {
  try {
    if (!fs.existsSync(GRAPH_PATH)) {
      return {};
    }

    const raw = fs.readFileSync(GRAPH_PATH, "utf8");
    if (!raw.trim()) return {};

    return JSON.parse(raw) as RoleGraph;
  } catch (err) {
    console.error("[RoleGraphStore] Failed to load graph:", err);
    return {};
  }
}

/**
 * Save graph ke disk (overwrite seluruh file).
 */
export function saveRoleGraph(graph: RoleGraph) {
  try {
    const json = JSON.stringify(graph, null, 2);
    fs.writeFileSync(GRAPH_PATH, json, "utf8");
  } catch (err) {
    console.error("[RoleGraphStore] Failed to save graph:", err);
  }
}

/**
 * Ambil graph node berdasarkan slug.
 * Return undefined jika belum ada.
 */
export function getGraphNode(slug: string): RoleGraphNode | undefined {
  const graph = loadRoleGraph();
  return graph[slug];
}

/**
 * Insert/update graph node untuk 1 role.
 */
export function upsertGraphNode(node: RoleGraphNode) {
  const graph = loadRoleGraph();
  graph[node.slug] = node;
  saveRoleGraph(graph);
}

/**
 * Helper QA:
 * - apakah semua roles punya related list?
 * - minimal 3 related?
 */
export function getGraphStatus(): RoleGraphStatus[] {
  const graph = loadRoleGraph();
  const roles = getAllRoles();

  return roles.map((role) => {
    const node = graph[role.slug];

    if (!node) {
      return {
        slug: role.slug,
        relatedCount: 0,
        ok: false,
      };
    }

    return {
      slug: role.slug,
      relatedCount: node.related.length,
      ok: node.related.length >= 3,
    };
  });
}
