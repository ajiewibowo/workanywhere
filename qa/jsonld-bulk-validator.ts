// qa/jsonld-bulk-validator.ts
// Run: pnpm tsx qa/jsonld-bulk-validator.ts
// Validate JSON-LD for many role pages in batch

import { validateJsonLd } from "../lib/programmatic/validator/jsonld-validator";
import slugs from "../lib/programmatic/data/role-slugs.json"; 
// NOTE: Provide a JSON file containing role slugs (safe-mode)

async function runBulk() {
  console.log("🚀 JSON-LD Bulk Validation Started");
  let okCount = 0;
  let failCount = 0;

  for (const slug of slugs) {
    const res = await validateJsonLd(slug);

    if (res.ok) {
      console.log(`✅ ${slug}`);
      okCount++;
    } else {
      console.log(`❌ ${slug} →`, res.errors.join(", "));
      failCount++;
    }
  }

  console.log("\n📊 Validation Summary:");
  console.log(`✓ Valid JSON-LD: ${okCount}`);
  console.log(`✗ Errors: ${failCount}`);

  console.log("\n🎉 Done.");
}

runBulk();
