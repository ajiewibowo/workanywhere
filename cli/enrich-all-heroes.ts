#!/usr/bin/env tsx
/**
 * Batch enrichment script untuk semua role heroes
 * Usage: pnpm tsx cli/enrich-all-heroes.ts
 *
 * IDEMPOTENT: Safe to run multiple times - akan skip roles yang sudah di-enrich
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { enrichHeroIfNeeded } from "@/lib/programmatic/enrichment/enrich-hero";
import { ROLES } from "@/lib/programmatic/data/roles.config";

async function main() {
  console.log(`\n[ENRICH_ALL_HEROES] Starting batch enrichment for ${ROLES.length} roles\n`);

  let enriched = 0;
  let skipped = 0;
  let errors = 0;

  for (const role of ROLES) {
    const { slug } = role;

    try {
      console.log(`\n[${enriched + skipped + errors + 1}/${ROLES.length}] Processing: ${slug}`);
      await enrichHeroIfNeeded(slug);

      // Check if it was actually enriched or skipped
      // (enrichHeroIfNeeded logs akan memberitahu kita)
      enriched++;

      // Rate limiting - wait 1 second between API calls to avoid hitting OpenAI limits
      await new Promise(resolve => setTimeout(resolve, 1000));
    } catch (error) {
      console.error(`[ERROR] Failed to enrich ${slug}:`, error);
      errors++;
    }
  }

  console.log(`\n[ENRICH_ALL_HEROES] COMPLETE!`);
  console.log(`  Total roles: ${ROLES.length}`);
  console.log(`  Processed: ${enriched}`);
  console.log(`  Errors: ${errors}`);
  console.log();
}

main().catch(console.error);
