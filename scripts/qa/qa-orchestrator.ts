// scripts/qa/qa-orchestrator.ts

import { runRewriteOrchestration } from "../../lib/programmatic/agent/orchestrator/orchestrator-v3.ts";
import { getRolePageSample } from "../../lib/programmatic/data/sample-role.ts";

async function main() {
  console.log("=== QA ORCHESTRATOR v3 ===");

  const sample = await getRolePageSample();
  if (!sample) {
    console.error("No sample role page found.");
    return;
  }

  const input = {
    slug: sample.slug,
    sourceContent: sample.content,
    metadata: { qa: true },
  };

  const result = await runRewriteOrchestration(input);

  console.log("\n--- RESULT ---");
  console.log("OK:", result.ok);
  console.log("Decision:", result.decision);
  console.log("Score:", result.evaluation?.overall_score);
  console.log("Policy:", result.policy);
  console.log("Safety:", result.safety?.status || (result.safety?.ok ? "OK" : "FAIL"));
  console.log("Reasons:", result.reasons);

  console.log("\n--- META ---");
  console.log("Duration:", result.meta?.durationMs, "ms");
  console.log("Cost:", result.meta?.costUsd, "USD");

  console.log("\n--- LOGS ---");
  console.table(result.meta?.logs ?? []);
}

main()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });

