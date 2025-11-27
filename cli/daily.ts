// scripts/daily.ts
// CLI script untuk daily cron (NOOP - lightweight heartbeat)
// Usage: tsx scripts/daily.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { sendCronDiscordLog } from "@/lib/discord/cronLog";

async function main() {
  const jobName = "daily";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting daily cron (NOOP)...`);

  try {
    // Daily cron is now a lightweight heartbeat only
    // Heavy pipeline moved to granular cron routes
    const durationMs = Date.now() - startedAt;

    console.log(`[${jobName}] ✅ Daily cron completed (NOOP)`);
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);

    // Send Discord log
    await sendCronDiscordLog({
      job: jobName,
      status: "success",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        message: "Daily cron is now a lightweight heartbeat only.",
      },
    });

    console.log(`[${jobName}] ✅ All steps completed successfully`);
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error(`[${jobName}] ❌ Error:`, error);

    // Send error to Discord
    await sendCronDiscordLog({
      job: jobName,
      status: "error",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[daily] ❌ Unhandled error:", err);
  process.exit(1);
});

