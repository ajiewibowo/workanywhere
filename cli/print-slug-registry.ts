#!/usr/bin/env tsx
// cli/print-slug-registry.ts

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  // Dynamic import to ensure dotenv loads first
  const { getSlugRegistry } = await import("@/lib/programmatic/data/slug-registry");

  console.log("=== Slug Registry v1 ===");
  const items = await getSlugRegistry();

  console.log("\nslug | status | lastEnrichedAt");
  console.log("-".repeat(60));

  items.slice(0, 50).forEach((item) => {
    console.log(`${item.slug} | ${item.status} | ${item.lastEnrichedAt}`);
  });

  const total = items.length;
  const pending = items.filter((i) => i.status === "pending").length;
  const enriched = items.filter((i) => i.status === "enriched").length;
  const failed = items.filter((i) => i.status === "failed").length;

  console.log("\n--- SUMMARY ---");
  console.log(`Total slugs: ${total}`);
  console.log(`Pending: ${pending}`);
  console.log(`Enriched: ${enriched}`);
  console.log(`Failed: ${failed}`);

  console.log("\n[REGISTRY_CLI] Done.");
}

main();
