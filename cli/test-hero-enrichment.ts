#!/usr/bin/env tsx
/**
 * Test script untuk hero enrichment
 * Usage: pnpm tsx cli/test-hero-enrichment.ts <slug>
 * Example: pnpm tsx cli/test-hero-enrichment.ts software-engineer
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { enrichHeroIfNeeded } from "@/lib/programmatic/enrichment/enrich-hero";
import { getRoleInsightsData } from "@/lib/roles/get-role-insights-data";

async function main() {
  const slug = process.argv[2];

  if (!slug) {
    console.error("Usage: pnpm tsx cli/test-hero-enrichment.ts <slug>");
    console.error("Example: pnpm tsx cli/test-hero-enrichment.ts software-engineer");
    process.exit(1);
  }

  console.log(`\n[TEST_HERO_ENRICHMENT] Starting for: ${slug}\n`);

  // 1) Show current state
  console.log("--- BEFORE ENRICHMENT ---");
  const before = await getRoleInsightsData(slug);
  if (before) {
    console.log("Hero:", before.hero || "(none)");
    console.log("Summary:", before.summary || "(none)");
  } else {
    console.log("No insights data found!");
  }

  // 2) Run enrichment
  console.log("\n--- RUNNING ENRICHMENT ---");
  await enrichHeroIfNeeded(slug);

  // 3) Show updated state
  console.log("\n--- AFTER ENRICHMENT ---");
  const after = await getRoleInsightsData(slug);
  if (after) {
    console.log("Hero:", after.hero || "(none)");
    console.log("Summary:", after.summary || "(none)");
  }

  console.log("\n[TEST_HERO_ENRICHMENT] Done!\n");
}

main().catch(console.error);
