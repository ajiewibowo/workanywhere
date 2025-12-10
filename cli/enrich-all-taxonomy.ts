#!/usr/bin/env tsx
/**
 * Batch taxonomy enrichment for all roles
 * Usage: pnpm tsx cli/enrich-all-taxonomy.ts
 *
 * IDEMPOTENT: Safe to run multiple times
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  // Dynamic import to ensure dotenv loads first
  const { enrichAllRoleTaxonomy } = await import("@/lib/programmatic/enrichment/enrich-taxonomy");
  console.log("=".repeat(60));
  console.log("Batch Taxonomy Enrichment for All Roles");
  console.log("=".repeat(60));
  console.log("");
  console.log("This will:");
  console.log("  1. Extract skill stats for all roles");
  console.log("  2. Classify role families");
  console.log("  3. Build auto-related roles");
  console.log("  4. Save to role_enriched table");
  console.log("");
  console.log("=".repeat(60));
  console.log("");

  try {
    await enrichAllRoleTaxonomy();
    console.log("");
    console.log("=".repeat(60));
    console.log("✓ Batch enrichment complete!");
    console.log("=".repeat(60));
  } catch (err) {
    console.error("");
    console.error("=".repeat(60));
    console.error("✗ Batch enrichment failed!");
    console.error("=".repeat(60));
    console.error(err);
    process.exit(1);
  }
}

main();
