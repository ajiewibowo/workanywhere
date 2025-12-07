const { runRewriteOrchestration } = require("../dist/lib/programmatic/agent/orchestrator/orchestrator-v3.js");

async function main() {
  const slugs = process.argv.slice(2);

  if (slugs.length === 0) {
    console.error("No slugs provided!");
    process.exit(1);
  }

  console.log("Running orchestrator for", slugs.length, "roles...\n");

  for (const slug of slugs) {
    console.log("🔧 Processing:", slug);

    try {
      await runRewriteOrchestration({
        slug,
        sourceContent: ""
      });

      console.log("✅ Done:", slug);
    } catch (err) {
      console.error("❌ Error on", slug, err);
    }
  }

  console.log("\n🎉 ALL DONE!");
}

main();
