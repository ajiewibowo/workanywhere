#!/usr/bin/env tsx
/**
 * Test single role taxonomy enrichment
 * Usage: pnpm tsx cli/test-taxonomy-enrichment.ts <slug>
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  // Dynamic import to ensure dotenv loads first
  const { enrichRoleTaxonomy } = await import("@/lib/programmatic/enrichment/enrich-taxonomy");
  const { ProgrammaticRoleSlug } = await import("@/lib/programmatic/types");

  const slug = (process.argv[2] || "software-engineer") as any;

  console.log("=".repeat(60));
  console.log("Testing Taxonomy Enrichment");
  console.log("=".repeat(60));
  console.log("Role:", slug);
  console.log("=".repeat(60));
  console.log("");

  try {
    await enrichRoleTaxonomy(slug);
    console.log("");
    console.log("=".repeat(60));
    console.log("✓ Enrichment complete!");
    console.log("=".repeat(60));
  } catch (err) {
    console.error("");
    console.error("=".repeat(60));
    console.error("✗ Enrichment failed!");
    console.error("=".repeat(60));
    console.error(err);
    process.exit(1);
  }
}

main();
