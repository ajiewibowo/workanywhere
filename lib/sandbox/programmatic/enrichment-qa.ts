// lib/sandbox/programmatic/enrichment-qa.ts

import { getEnrichmentForKeyword } from "../../programmatic/ai-enrichment";
import { KEYWORDS } from "../../programmatic/data/keywords";

async function run() {
  console.log("=== Phase 11 Skeleton QA – Enrichment Engine (ALL KEYWORDS) ===\n");

  const slugs = KEYWORDS.map((k) => k.slug);

  console.log(`Total keywords detected: ${slugs.length}`);
  console.log("Slugs:", slugs.join(", "));
  console.log("-------------------------------------------------\n");

  let successCount = 0;
  let errorCount = 0;

  for (const slug of slugs) {
    console.log(`▶ Testing slug: ${slug}`);

    try {
      const result = await getEnrichmentForKeyword(slug);

      console.log("  flags:", result.flags);
      console.log("  weakSections:", result.flags.weakSections);
      console.log("  expertInsight.id:", result.expertInsight?.id ?? "null");
      console.log(
        "  expertInsight.content (preview):",
        result.expertInsight?.content
          ? result.expertInsight.content.slice(0, 80) + "..."
          : "null"
      );
      console.log("");

      successCount++;
    } catch (err) {
      console.error(`  ❌ ERROR for slug ${slug}:`, err);
      console.log("");
      errorCount++;
    }

    console.log("-------------------------------------------------\n");
  }

  console.log("=== Summary ===");
  console.log(`✅ Success: ${successCount}`);
  console.log(`❌ Errors:  ${errorCount}`);
  console.log("Done.\n");
}

run().catch((err) => {
  console.error("Unexpected error in enrichment QA:", err);
});
