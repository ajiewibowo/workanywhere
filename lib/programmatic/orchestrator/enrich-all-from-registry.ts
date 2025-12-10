// lib/programmatic/orchestrator/enrich-all-from-registry.ts
"use server";

import { getSlugRegistry } from "@/lib/programmatic/data/slug-registry";
import { enrichRoleTaxonomy } from "@/lib/programmatic/enrichment/enrich-taxonomy";
import { ProgrammaticRoleSlug } from "@/lib/programmatic/types";

// Optional logger util
function log(msg: string) {
  console.log(`[ENRICH_REGISTRY] ${msg}`);
}

export type EnrichRegistrySummary = {
  processed: number;
  failed: number;
};

/**
 * Orchestrator v1
 * Memproses semua slug dalam registry (pending saja) secara sequential.
 * Idempotent: enrichRoleTaxonomy sudah idempotent per design.
 */
export async function enrichAllFromRegistry(): Promise<EnrichRegistrySummary> {
  const registry = await getSlugRegistry();
  log(`Loaded registry size=${registry.length}`);

  let processed = 0;
  let failed = 0;

  for (const item of registry) {
    if (item.status !== "pending") {
      log(`⊘ Skipping slug="${item.slug}" status=${item.status}`);
      continue;
    }

    try {
      const start = Date.now();
      log(`→ Enriching slug="${item.slug}" status=${item.status}`);

      // Enrichment engine (Phase 32)
      await enrichRoleTaxonomy(item.slug as ProgrammaticRoleSlug);

      const durationMs = Date.now() - start;
      processed++;

      log(`✓ Done slug="${item.slug}" | time=${durationMs}ms`);
    } catch (err) {
      failed++;
      log(`❌ Failed slug="${item.slug}"`);
      console.error(err);
    }
  }

  log(`Finished. processed=${processed} failed=${failed}`);

  return {
    processed,
    failed,
  };
}
