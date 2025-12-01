/**
 * Programmatic Bulk Generation Worker Script
 * 
 * CLI script untuk menjalankan bulk generation di VPS worker via cron.
 * Tidak memanggil endpoint Vercel, langsung menggunakan engine yang ada.
 * 
 * Usage:
 *   tsx scripts/run-programmatic-bulk.ts [--strategy=fill-missing] [--limit=5] [--reason=worker-bulk-fill-missing]
 * 
 * Environment variables:
 *   PROGRAMMATIC_LANDING_AI_MODE              - AI mode: "off" | "stub" | "ai" (default: "stub")
 *   PROGRAMMATIC_LANDING_BULK_DISCORD_WEBHOOK_URL - Discord webhook URL untuk summary (optional)
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { runBulkGeneration } from "@/lib/programmatic/landing/content-batch";
import type { BatchStrategy, BulkGenerationResult } from "@/lib/programmatic/landing/content-batch";

/**
 * Parse CLI arguments manually
 */
function parseArgs(): {
  strategy: BatchStrategy;
  limit: number;
  reason: string;
} {
  const args = process.argv.slice(2);
  
  let strategy: BatchStrategy = "fill-missing";
  let limit = 5;
  let reason = "";

  for (const arg of args) {
    if (arg.startsWith("--strategy=")) {
      const value = arg.split("=")[1];
      if (value === "fill-missing" || value === "upgrade-low-tier") {
        strategy = value as BatchStrategy;
      }
    } else if (arg.startsWith("--limit=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value > 0) {
        limit = value;
      }
    } else if (arg.startsWith("--reason=")) {
      reason = arg.split("=")[1];
    }
  }

  // Default reason jika tidak diset
  if (!reason) {
    reason = `worker-bulk-${strategy}`;
  }

  return { strategy, limit, reason };
}

/**
 * Send summary to Discord webhook
 */
async function sendDiscordSummary(
  result: BulkGenerationResult,
  options: { strategy: BatchStrategy; limit: number }
): Promise<void> {
  const webhookUrl = process.env.PROGRAMMATIC_LANDING_BULK_DISCORD_WEBHOOK_URL;
  
  if (!webhookUrl) {
    return; // Skip jika webhook URL tidak diset
  }

  const { strategy, limit } = options;
  const { processed, created, upgraded, skipped, errors, tokensInputTotal, tokensOutputTotal, items } = result;

  const errorItems = items.filter((i) => i.error);
  const errorMessages = errorItems.length > 0
    ? `⚠️ Errors:\n${errorItems.map((i) => `- ${i.slug}: ${i.error}`).join("\n")}`
    : "";

  const content = [
    "✅ Programmatic Bulk Generation finished",
    `Strategy: ${strategy}, Limit: ${limit}`,
    `Processed: ${processed}, Created: ${created}, Upgraded: ${upgraded}, Skipped: ${skipped}, Errors: ${errors}`,
    `Tokens: in=${tokensInputTotal}, out=${tokensOutputTotal}`,
    errorMessages,
  ]
    .filter(Boolean)
    .join("\n");

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        username: "WA.pro Programmatic Worker",
        content,
      }),
    });

    if (!response.ok) {
      console.error(`[PROGRAMMATIC BULK] Failed to send Discord webhook: ${response.status} ${response.statusText}`);
    }
  } catch (error) {
    console.error("[PROGRAMMATIC BULK] Error sending Discord webhook:", error);
  }
}

/**
 * Format item for console output
 */
function formatItem(item: BulkGenerationResult["items"][0]): string {
  const parts = [`slug: ${item.slug}`, `action: ${item.action}`];
  
  if (item.tier) {
    parts.push(`tier: ${item.tier}`);
  }
  
  if (item.qualityScore !== undefined) {
    parts.push(`quality: ${item.qualityScore}`);
  }
  
  if (item.tokensInput !== undefined && item.tokensOutput !== undefined) {
    parts.push(`tokens: ${item.tokensInput}/${item.tokensOutput}`);
  }
  
  if (item.error) {
    parts.push(`error: ${item.error.substring(0, 50)}${item.error.length > 50 ? "..." : ""}`);
  }
  
  return `- ${parts.join(" | ")}`;
}

/**
 * Main function
 */
async function main() {
  const { strategy, limit, reason } = parseArgs();
  const aiMode = process.env.PROGRAMMATIC_LANDING_AI_MODE || "stub";
  const timestamp = new Date().toISOString();

  console.log("=== Programmatic Bulk Generation (Worker) ===");
  console.log(`Strategy: ${strategy}`);
  console.log(`Limit: ${limit}`);
  console.log(`AI Mode: ${aiMode}`);
  console.log(`Reason: ${reason}`);
  console.log(`Timestamp: ${timestamp}`);
  console.log("");

  try {
    const result = await runBulkGeneration({
      strategy,
      limit,
      reason,
    });

    console.log("=== Results ===");
    console.log(`Processed: ${result.processed}`);
    console.log(`Created: ${result.created}`);
    console.log(`Upgraded: ${result.upgraded}`);
    console.log(`Skipped: ${result.skipped}`);
    console.log(`Errors: ${result.errors}`);
    console.log("");
    console.log(`Total Tokens - Input: ${result.tokensInputTotal}, Output: ${result.tokensOutputTotal}`);
    console.log("");

    // Show items (max 10)
    const itemsToShow = result.items.slice(0, 10);
    if (itemsToShow.length > 0) {
      console.log("Items:");
      for (const item of itemsToShow) {
        console.log(formatItem(item));
      }
      if (result.items.length > 10) {
        console.log(`... and ${result.items.length - 10} more items`);
      }
      console.log("");
    }

    // Send Discord summary
    await sendDiscordSummary(result, { strategy, limit });

    // Exit with error code if there are errors
    if (result.errors > 0) {
      console.error(`[PROGRAMMATIC BULK] Completed with ${result.errors} error(s)`);
      process.exit(1);
    }

    console.log("[PROGRAMMATIC BULK] ✅ Completed successfully");
    process.exit(0);
  } catch (error: any) {
    console.error("[PROGRAMMATIC BULK] Fatal error:", error);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[PROGRAMMATIC BULK] Unhandled error:", err);
  process.exit(1);
});

