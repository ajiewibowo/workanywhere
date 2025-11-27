// scripts/insights-weekly-digest.ts
// CLI script untuk Discord weekly insights digest
// Usage: tsx scripts/insights-weekly-digest.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getInsightsSummary } from "@/lib/analytics/insightsSummary";
import { generateInsightsNarrative } from "@/lib/analytics/insightsNarrator";

/**
 * Format number with locale
 */
function fmt(n: number): string {
  return n.toLocaleString("en-US");
}

/**
 * Format percentage (from fraction to percentage string)
 */
function fmtPct(n: number): string {
  const sign = n >= 0 ? "+" : "";
  return `${sign}${(n * 100).toFixed(1)}%`;
}

async function main() {
  const jobName = "insights-weekly-digest";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting weekly insights digest...`);

  try {
    // Get summary for last 7 days
    const summary = await getInsightsSummary("7d");
    const narrative = generateInsightsNarrative(summary);

    // Format Discord message
    const lines: string[] = [
      "📊 **WorkAnywhere Weekly Insights (7d)**",
      "",
      `Visitors: ${fmt(summary.current.visitors)}${
        summary.deltas
          ? ` (${fmtPct(summary.deltas.visitorsChangePct)})`
          : ""
      }`,
      `Job Clicks: ${fmt(summary.current.jobClicks)}${
        summary.deltas
          ? ` (${fmtPct(summary.deltas.jobClicksChangePct)})`
          : ""
      }`,
      summary.current.ctr
        ? `CTR: ${fmtPct(summary.current.ctr)}${
            summary.deltas
              ? ` (${fmtPct(summary.deltas.ctrChangePct)})`
              : ""
          }`
        : "",
      "",
      `Top Source: ${summary.dominantSource ?? "-"}`,
      `AI Referrals: ${fmt(summary.aiReferrers.totalVisitors)} visitors`,
      summary.bestPerformingPage
        ? `Top Page: ${summary.bestPerformingPage.url}`
        : "",
      "",
      "🧠 **AI Summary**:",
      narrative,
    ].filter(Boolean); // Remove empty strings

    const content = lines.join("\n");

// Send to Discord webhook
const webhookUrl =
  process.env.DISCORD_INSIGHTS_WEBHOOK_URL ||
  process.env.DISCORD_WEBHOOK_URL;

if (!webhookUrl) {
  console.error(
    "Missing DISCORD_INSIGHTS_WEBHOOK_URL or DISCORD_WEBHOOK_URL"
  );
  process.exit(1);
}


    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error(
        "Failed to send Discord insights",
        res.status,
        errorText
      );
      process.exit(1);
    }

    const durationMs = Date.now() - startedAt;
    console.log(
      `✅ Weekly insights sent to Discord (${(durationMs / 1000).toFixed(1)}s)`
    );
  } catch (err) {
    console.error(`[${jobName}] Failed:`, err);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error("Insights weekly digest failed", err);
  process.exit(1);
});

