// scripts/qa/qa-enhancer.ts
import { enhanceContentV1 } from "../../lib/programmatic/agent/enhancer/enhancer-v1.ts";
import { getRolePageSample } from "../../lib/programmatic/data/sample-role.ts";

console.log("=== QA ENHANCER v1 ===");

async function run() {
  const sample = await getRolePageSample();
  if (!sample) {
    console.error("No sample found.");
    return;
  }

  console.log("\nSlug:", sample.slug);

  const result = await enhanceContentV1({
    slug: sample.slug,
    original: sample.content,
    rewritten: sample.content, // for QA we reuse the original as 'rewritten'
  });

  console.log("\n--- ENHANCED OUTPUT ---\n");
  console.log(result.enhanced);

  console.log("\n--- REASONS ---");
  for (const r of result.reasons) {
    console.log("-", r);
  }

  console.log("\n--- DONE ---");
}

run()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

