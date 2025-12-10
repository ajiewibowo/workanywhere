// lib/programmatic/data/slug-registry.ts
"use server";

import { buildSlugRegistry, SlugRegistryItem } from "./slug-registry-builder";

/**
 * Entry point untuk mengambil Slug Registry v1.
 * Idempotent — setiap call akan membangun registry dari jobs table.
 */
export async function getSlugRegistry(): Promise<SlugRegistryItem[]> {
  const registry = await buildSlugRegistry();

  // Bisa diperkaya di versi v2, tapi untuk v1 langsung return
  return registry;
}
