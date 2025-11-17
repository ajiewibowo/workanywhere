// scripts/discord-daily-report.ts
// CLI script untuk Discord daily report (SEO metrics)
// Usage: tsx scripts/discord-daily-report.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getSupabaseAdmin } from "@/lib/supabase-client";
import { postDiscord } from "@/lib/discord";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

async function main() {
  const jobName = "discord-daily-report";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting Discord daily report...`);

  try {
    const supabase = getSupabaseAdmin();

    // Fetch index_reports for today & yesterday
    const { data: reports, error } = await supabase
      .from("index_reports")
      .select("created_at, indexed, discovered, unknown")
      .order("created_at", { ascending: false })
      .limit(2);

    if (error || !reports?.length) {
      const durationMs = Date.now() - startedAt;
      console.log(`[${jobName}] ⚠️  No data available`);

      const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
      await postDiscord(webhookUrl, "📊 Daily SEO Report\n\n❌ No data available");

      await sendCronDiscordLog({
        job: jobName,
        status: "warning",
        stats: {
          duration: `${(durationMs / 1000).toFixed(1)}s`,
          error: error?.message || "No data available",
        },
      });

      return;
    }

    const today = reports[0];
    const yesterday = reports[1] || { indexed: 0, discovered: 0, unknown: 0 };

    const diff = today.indexed - yesterday.indexed;

    const message = [
      `📅 **Daily SEO Report — ${new Date().toISOString().split("T")[0]}**`,
      `✅ Indexed: ${today.indexed}`,
      `🕐 Discovered: ${today.discovered}`,
      `❓ Unknown: ${today.unknown}`,
      diff > 0
        ? `📈 Trend: +${diff} indexed since yesterday`
        : diff < 0
        ? `📉 Trend: ${diff} indexed change`
        : `➖ No change since yesterday`,
    ].join("\n");

    const durationMs = Date.now() - startedAt;

    // Send formatted message to Discord
    const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
    await postDiscord(webhookUrl, message);

    // Send Discord log using sendCronDiscordLog helper
    await sendCronDiscordLog({
      job: jobName,
      status: "success",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        indexed: today.indexed,
        discovered: today.discovered,
        unknown: today.unknown,
        trend: diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : "0",
      },
    });

    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    console.log(`[${jobName}]   Indexed: ${today.indexed}`);
    console.log(`[${jobName}]   Discovered: ${today.discovered}`);
    console.log(`[${jobName}]   Unknown: ${today.unknown}`);
    console.log(`[${jobName}]   Trend: ${diff > 0 ? `+${diff}` : diff < 0 ? `${diff}` : "0"}`);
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
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[discord-daily-report] ❌ Unhandled error:", err);
  process.exit(1);
});

