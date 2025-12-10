#!/usr/bin/env tsx
// cli/enrich-all-from-registry.ts

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

async function main() {
  // Dynamic import to ensure dotenv loads first
  const { enrichAllFromRegistry } = await import(
    "@/lib/programmatic/orchestrator/enrich-all-from-registry"
  );
  const { sendDiscordCronReport } = await import(
    "@/lib/programmatic/utils/discord-webhook"
  );

  const started = new Date();
  console.log("=== ENRICH FROM SLUG REGISTRY (v1) ===");

  const summary = await enrichAllFromRegistry();

  const finished = new Date();
  const durationSec = ((finished.getTime() - started.getTime()) / 1000).toFixed(1);

  const messageLines = [
    "🧠 **WA.pro – Role Taxonomy Enrichment Cron (v1)**",
    `Processed: ${summary.processed}`,
    `Failed   : ${summary.failed}`,
    `Duration : ${durationSec}s`,
    `Started  : ${started.toISOString()}`,
    `Finished : ${finished.toISOString()}`,
  ];

  const discordMessage = messageLines.join("\n");

  await sendDiscordCronReport(discordMessage);

  console.log("[ENRICH_REGISTRY_CLI] Done.");
}

main();
