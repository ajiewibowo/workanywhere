import { aggregateRoleMetrics } from "./aggregateRoleMetrics";

async function main() {
  console.log("[METRICS_ENGINE] Running manual aggregator…");
  await aggregateRoleMetrics();
  console.log("[METRICS_ENGINE] Done.");
  process.exit(0);
}

main().catch((err) => {
  console.error("[METRICS_ENGINE] Fatal error:", err);
  process.exit(1);
});
