#!/usr/bin/env tsx
// cli/test-normalizer-v2.ts

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  // Dynamic import to ensure dotenv loads first
  const { normalizeRoleSlugV2 } = await import("@/lib/programmatic/utils/normalize-role-slug");
  const { buildSlugRegistry } = await import("@/lib/programmatic/data/slug-registry-builder");

  console.log("=== TEST SLUG NORMALIZER v2 ===\n");

  const registry = await buildSlugRegistry();
  const samples = registry.slice(0, 30); // test 30 slugs

  samples.forEach((item, i) => {
    const before = item.slug;
    const after = normalizeRoleSlugV2(before);

    console.log(
      `${i + 1}. BEFORE: ${before}\n   AFTER : ${after}\n`
    );
  });

  console.log("[NORMALIZER_V2_TEST] Done.");
}

main();
