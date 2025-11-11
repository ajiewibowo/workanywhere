import { NextResponse } from "next/server";
import { logCronToDiscord } from "@/lib/discord-logger";
import { getSupabaseAdmin } from "@/lib/supabase-client";
import { isAuthorized } from "../_helpers";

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

      const webhookUrl =
        process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;
      if (webhookUrl) {
        try {
          await fetch(webhookUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              content: "📊 Daily SEO Report\n\n❌ No data available",
            }),
          });
        } catch (err) {
          console.error("[cron] Failed to send Discord message", err);
        }
      }

      return NextResponse.json({ ok: false, error: error?.message });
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
    const webhookUrl =
      process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;
    if (webhookUrl) {
      try {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: message }),
        });
      } catch (err) {
        console.error("[cron] Failed to send Discord message", err);
      }
    }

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

