import { NextResponse } from "next/server";
import { logCronToDiscord } from "@/lib/discord-logger";
import { getSupabaseAdmin } from "@/lib/supabase-client";
import { isAuthorized } from "../_helpers";
import { postDiscord } from "@/lib/discord";
import { getDiscordJobFeedDailySummary } from "@/lib/discordFeeds";
import { getLlmFeedHealth } from "@/lib/llmFeeds";

const formatUtcDateTime = (iso: string): string => {
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, "0");
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(
    d.getUTCDate()
  )} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())} UTC`;
};

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/discord-daily-report";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const supabase = getSupabaseAdmin();

    // Fetch index_reports for today & yesterday
    const { data: reports, error } = await supabase
      .from("index_reports")
      .select("created_at, indexed, discovered, unknown")
      .order("created_at", { ascending: false })
      .limit(2);

    if (error || !reports?.length) {
      await logCronToDiscord({
        route,
        status: "DONE",
        meta: { error: error?.message || "No data available" },
      });

      const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
      await postDiscord(webhookUrl, "📊 Daily SEO Report\n\n❌ No data available");

      return NextResponse.json({ ok: false, error: error?.message });
    }

    const today = reports[0];
    const yesterday = reports[1] || { indexed: 0, discovered: 0, unknown: 0 };

    const diff = today.indexed - yesterday.indexed;

    // Get Discord job feed summary
    const feedSummary = await getDiscordJobFeedDailySummary();

    // Get LLM feed health
    const llmHealth = await getLlmFeedHealth();

    // Build Discord feed block
    let discordFeedBlock = "📊 Discord Job Feed – `all-jobs` (last 24h, UTC)\n";

    if (!feedSummary.hasData) {
      discordFeedBlock += "• No runs logged in the last 24 hours.\n";
    } else {
      const statusEmoji = feedSummary.errorsCount === 0 ? "✅" : "⚠️";

      const lastRunAtFormatted = new Date(feedSummary.lastRunAt).toISOString().replace("T", " ").substring(0, 19) + " UTC";
      const lastJobSyncedAtFormatted = feedSummary.lastJobSyncedAt
        ? new Date(feedSummary.lastJobSyncedAt).toISOString().replace("T", " ").substring(0, 19) + " UTC"
        : null;

      discordFeedBlock += [
        `• Runs: ${feedSummary.runsCount} (errors: ${feedSummary.errorsCount})`,
        `• Jobs posted: ${feedSummary.jobsPostedTotal}`,
        `• Last run: ${lastRunAtFormatted}`,
        lastJobSyncedAtFormatted
          ? `• Last job synced up to: ${lastJobSyncedAtFormatted}`
          : null,
        "",
        `Status: ${statusEmoji} ${
          feedSummary.errorsCount === 0
            ? "Healthy"
            : "Degraded – check logs for failed Discord posts"
        }`,
      ]
        .filter(Boolean)
        .join("\n");
    }

    const llmStatusLine =
      llmHealth.status === "healthy"
        ? "Status: ✅ Healthy"
        : "Status: ⚠️ Degraded";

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
      "",
      discordFeedBlock,
      "",
      `🧠 LLM Feed Health`,
      `• Definitions: ${llmHealth.definitionsCount} items`,
      `• Remote companies: ${llmHealth.remoteCompaniesCount} items`,
      `• Guides: ${llmHealth.guidesCount} items`,
      `• Generated at: ${formatUtcDateTime(llmHealth.generatedAtUtc)}`,
      llmStatusLine,
    ].join("\n");

    const durationMs = Date.now() - startedAt;

    // Send formatted message to Discord
    const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
    await postDiscord(webhookUrl, message);

    await logCronToDiscord({
      route,
      status: "DONE",
      meta: { durationMs },
    });

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: { durationMs },
    });
    throw error;
  }
}

