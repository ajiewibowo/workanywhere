// scripts/check-index-status.ts
// CLI script untuk check Google Search Console index status
// Usage: tsx scripts/check-index-status.ts [--mode=priority|full] [--offset=0] [--limit=20]

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { inspectUrlIndexStatus } from "@/lib/gsc";
import { getSiteUrl } from "@/lib/site";
import { remoteJobsConfig } from "@/lib/remoteJobsConfig";
import { getSupabaseAdmin } from "@/lib/supabase-client";
import { postDiscord } from "@/lib/discord";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

const PRIORITY_CATEGORY_SLUGS = [
  "react",
  "typescript",
  "javascript",
  "product-manager",
  "salesforce",
  "marketing",
  "customer-support",
  "account-management",
];

const MAX_URLS_PER_RUN = 20; // safe limit: ~20 * 7s = 140s < 300s

// Derive all category slugs from remoteJobsConfig
const ALL_CATEGORY_SLUGS = remoteJobsConfig
  .map((c) => c.slug)
  .filter((slug): slug is string => Boolean(slug));

function parseArgs(): {
  mode: string;
  offset: number;
  limit: number;
} {
  const args = process.argv.slice(2);
  let mode = "priority";
  let offset = 0;
  let limit = MAX_URLS_PER_RUN;

  for (const arg of args) {
    if (arg.startsWith("--mode=")) {
      const value = arg.split("=")[1];
      if (value === "priority" || value === "full") {
        mode = value;
      }
    } else if (arg.startsWith("--offset=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value >= 0) {
        offset = value;
      }
    } else if (arg.startsWith("--limit=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value > 0 && value <= MAX_URLS_PER_RUN) {
        limit = value;
      }
    }
  }

  return { mode, offset, limit };
}

async function main() {
  const jobName = "check-index-status";
  const startedAt = Date.now();

  const { mode, offset, limit } = parseArgs();

  console.log(`[${jobName}] Starting index status check...`);
  console.log(`[${jobName}] Mode: ${mode}, Offset: ${offset}, Limit: ${limit}`);

  try {
    // Determine which slugs to check based on mode
    let selectedSlugs: string[];
    let totalCategories: number;

    if (mode === "full") {
      totalCategories = ALL_CATEGORY_SLUGS.length;
      selectedSlugs = ALL_CATEGORY_SLUGS.slice(offset, offset + limit);
    } else {
      // Default to priority mode (or invalid mode falls back to priority)
      totalCategories = PRIORITY_CATEGORY_SLUGS.length;
      selectedSlugs = PRIORITY_CATEGORY_SLUGS;
    }

    const baseUrl = getSiteUrl().replace(/\/$/, "");

    // Short-circuit if no URLs to check
    if (selectedSlugs.length === 0) {
      const durationMs = Date.now() - startedAt;
      console.log(`[${jobName}] ✅ No URLs to check`);

      const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
      const emptyMessage = `📊 **Index status – remote job categories**\n\nNo URLs to check for mode: ${mode}${mode === "full" ? `, offset: ${offset}` : ""}`;
      await postDiscord(webhookUrl, emptyMessage);

      await sendCronDiscordLog({
        job: jobName,
        status: "success",
        stats: {
          duration: `${(durationMs / 1000).toFixed(1)}s`,
          mode,
          checked: 0,
        },
      });

      return;
    }

    const urls = selectedSlugs.map(
      (slug) => `${baseUrl}/remote-jobs/${slug}`
    );

    const results = [];
    for (const url of urls) {
      const res = await inspectUrlIndexStatus(url);
      results.push(res);
    }

    // Aggregate counts for summary
    let totalIndexed = 0;
    let totalDiscovered = 0;
    let totalUnknown = 0;
    let totalCrawled = 0;

    for (const result of results) {
      if (result.verdict === "INDEXED") {
        totalIndexed++;
      } else if (result.verdict === "DISCOVERED") {
        totalDiscovered++;
      } else if (result.verdict === "CRAWLED") {
        totalCrawled++;
        totalUnknown++;
      } else {
        // UNKNOWN, NOT_FOUND, etc.
        totalUnknown++;
      }
    }

    // Store summary in index_reports table
    try {
      const supabase = getSupabaseAdmin();
      const { error: insertError } = await supabase
        .from("index_reports")
        .insert({
          mode,
          indexed: totalIndexed,
          discovered: totalDiscovered,
          unknown: totalUnknown,
        });

      if (insertError) {
        console.error("[check-index-status] Failed to insert index report:", insertError);
      }
    } catch (error: any) {
      console.error("[check-index-status] Error storing index report:", error);
      // Don't throw - continue with Discord logging even if DB insert fails
    }

    // Build a compact Discord message.
    const lines = results.map((r) => {
      const statusEmoji =
        r.verdict === "INDEXED"
          ? "✅"
          : r.verdict === "DISCOVERED"
          ? "🕐"
          : r.verdict === "CRAWLED"
          ? "📥"
          : r.verdict === "NOT_FOUND"
          ? "❌"
          : "❓";

      const shortUrl = r.url.replace(baseUrl, "");
      const coverage = r.coverageState ? ` (${r.coverageState})` : "";
      const lastCrawl = r.lastCrawlTime
        ? ` — last crawl: ${r.lastCrawlTime}`
        : "";

      return `${statusEmoji} \`${shortUrl}\` — ${r.verdict}${coverage}${lastCrawl}`;
    });

    // Build header with mode and slice information
    const headerLine =
      mode === "full"
        ? `📊 **Index status – remote job categories (full mode, ${selectedSlugs.length}/${totalCategories} URLs, offset ${offset})**`
        : `📊 **Index status – remote job categories (priority mode, ${selectedSlugs.length}/${totalCategories} URLs)**`;

    const message = [headerLine, "", ...lines].join("\n");

    const durationMs = Date.now() - startedAt;

    // Send the formatted message to Discord webhook directly
    const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
    await postDiscord(webhookUrl, message);

    // Send Discord log using sendCronDiscordLog helper
    await sendCronDiscordLog({
      job: jobName,
      status: "success",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        mode,
        checked: urls.length,
        indexed: totalIndexed,
        discovered: totalDiscovered,
        crawled: totalCrawled,
        unknown: totalUnknown,
      },
    });

    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    console.log(`[${jobName}]   Checked: ${urls.length}`);
    console.log(`[${jobName}]   Indexed: ${totalIndexed}`);
    console.log(`[${jobName}]   Discovered: ${totalDiscovered}`);
    console.log(`[${jobName}]   Crawled: ${totalCrawled}`);
    console.log(`[${jobName}]   Unknown: ${totalUnknown}`);
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[${jobName}] ──────────────────────────────────────`);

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
        mode,
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[check-index-status] ❌ Unhandled error:", err);
  process.exit(1);
});

