// lib/sandbox/programmatic/enrichment-llm-qa.ts

import { getEnrichmentForKeyword } from "../../programmatic/ai-enrichment";

// Batasi dulu ke beberapa slug favorit biar hemat token.
const TEST_SLUGS: string[] = [
  "remote-product-manager",
  "remote-software-engineer",
  "entry-level-remote-jobs",
];

async function run() {
  console.log("=== Phase 11 – LLM Expert Insight QA ===\n");

  console.log(`OPENAI_API_KEY set: ${Boolean(process.env.OPENAI_API_KEY)}`);
  console.log("Test slugs:", TEST_SLUGS.join(", "));
  console.log("-------------------------------------------------\n");

  let successCount = 0;
  let errorCount = 0;

  for (const slug of TEST_SLUGS) {
    console.log(`▶ Testing slug (LLM): ${slug}`);

    try {
      const result = await getEnrichmentForKeyword(slug);

      console.log("  flags:", result.flags);
      console.log("  weakSections:", result.flags.weakSections);

      if (!result.expertInsight) {
        console.log("  expertInsight: null (no block generated)");
      } else {
        console.log("  expertInsight.id:", result.expertInsight.id);
        console.log(
          "  expertInsight.content (preview):",
          result.expertInsight.content
            ? result.expertInsight.content.slice(0, 280) + "..."
            : "EMPTY_CONTENT"
        );
      }

      console.log("");
      successCount++;
    } catch (error) {
      console.error(`  ❌ ERROR for slug ${slug}:`, error);
      console.log("");
      errorCount++;
    }

    console.log("-------------------------------------------------\n");
  }

  console.log("=== Summary (LLM QA) ===");
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Errors:  ${errorCount}`);
  console.log("Done.\n");
}

run().catch((err) => {
  console.error("Unexpected error in enrichment LLM QA:", err);
});
