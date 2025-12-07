import { config } from "dotenv";
// Load .env.local (Next style)
config({ path: ".env.local" });

import { runRewriteOrchestration } from "../lib/programmatic/agent/orchestrator/orchestrator-v3";

async function main() {
  const slugs = process.argv.slice(2);

  if (slugs.length === 0) {
    console.error("❌ No slugs provided.");
    process.exit(1);
  }

  console.log("🚀 Running orchestrator for", slugs.length, "roles...");

  for (const slug of slugs) {
    console.log(`🔧 Processing: ${slug}`);

    await runRewriteOrchestration({
      slug,
      sourceContent: "",
    });

    console.log(`✅ Done: ${slug}`);
  }

  console.log("\n🎉 ALL DONE!");
}

main();
