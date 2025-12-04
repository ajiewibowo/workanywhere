// lib/programmatic/semantic/role-semantic-store.ts

/**
 * Role Semantic Store v2
 *
 * Penyimpanan central untuk semantic data semua roles.
 * File ini:
 * - load & save semantic JSON
 * - menyediakan helper get/set/upsert secara aman
 * - idempotent
 * - server-only
 */

import fs from "node:fs";
import path from "node:path";

import {
  RoleSemanticData,
  RoleSemanticStatus,
} from "@/lib/programmatic/semantic/role-semantic-schema";
import { getAllRoles } from "@/lib/programmatic/role-factory/RoleFactory";

/**
 * Lokasi file semantic store.
 * Disimpan di repo supaya versioned:
 *   lib/programmatic/data/role-semantic.json
 */
const SEMANTIC_STORE_PATH = path.join(
  process.cwd(),
  "lib/programmatic/data/role-semantic.json",
);

/**
 * Load semantic file dari disk.
 * Jika file belum ada → return {}.
 */
export function loadAllRoleSemantic(): Record<string, RoleSemanticData> {
  try {
    if (!fs.existsSync(SEMANTIC_STORE_PATH)) {
      return {};
    }

    const raw = fs.readFileSync(SEMANTIC_STORE_PATH, "utf8");
    if (!raw.trim()) return {};

    return JSON.parse(raw) as Record<string, RoleSemanticData>;
  } catch (err) {
    console.error("[SemanticStore] Failed to load semantic file:", err);
    return {};
  }
}

/**
 * Simpan dictionary semantic data ke file JSON.
 */
function saveAllRoleSemantic(data: Record<string, RoleSemanticData>) {
  try {
    const json = JSON.stringify(data, null, 2);
    fs.writeFileSync(SEMANTIC_STORE_PATH, json, "utf8");
  } catch (err) {
    console.error("[SemanticStore] Failed to save semantic file:", err);
  }
}

/**
 * Ambil semantic data untuk 1 role.
 * Return undefined jika belum ada.
 */
export function getRoleSemantic(
  slug: string,
): RoleSemanticData | undefined {
  const store = loadAllRoleSemantic();
  return store[slug];
}

/**
 * Upsert semantic role.
 * - overwrite jika sudah ada,
 * - insert jika belum ada.
 */
export function upsertRoleSemantic(data: RoleSemanticData) {
  const store = loadAllRoleSemantic();

  store[data.slug] = {
    ...data,
    meta: {
      ...data.meta,
      lastUpdated: new Date().toISOString(),
    },
  };

  saveAllRoleSemantic(store);
}

/**
 * Ambil status semantic untuk semua roles:
 * - apakah semantic sudah ada?
 * - kapan terakhir update?
 * Dipakai untuk QA page Phase 6.
 */
export function getSemanticStatusForRoles(): RoleSemanticStatus[] {
  const store = loadAllRoleSemantic();
  const roles = getAllRoles();

  return roles.map((role) => {
    const semantic = store[role.slug];

    return {
      slug: role.slug,
      hasSemantic: Boolean(semantic),
      lastUpdated: semantic?.meta.lastUpdated,
      source: semantic?.meta.source,
      confidence: semantic?.meta.confidence,
    };
  });
}
