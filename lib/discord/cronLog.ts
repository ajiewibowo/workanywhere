// lib/discord/cronLog.ts
// Helper untuk mengirim Discord logs dari ingestion jobs (scrape scripts)

export type CronStatus = "success" | "warning" | "error";

export async function sendCronDiscordLog(payload: {
  job: string;
  status: CronStatus;
  stats?: Record<string, any>;
  note?: string;
}) {
  const webhookUrl =
    process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn(
      "[discord] DISCORD_CRON_WEBHOOK_URL or DISCORD_WEBHOOK_URL not set. Skipping Discord log."
    );
    return;
  }

  const emojiMap: Record<CronStatus, string> = {
    success: "✅",
    warning: "⚠️",
    error: "❌",
  };

  const emoji = emojiMap[payload.status];
  const lines = [`${emoji} **${payload.job}**`];

  if (payload.stats && Object.keys(payload.stats).length > 0) {
    const statsLines = Object.entries(payload.stats)
      .filter(([_, value]) => value !== undefined && value !== null)
      .map(([key, value]) => `  • ${key}: ${value}`);

    if (statsLines.length > 0) {
      lines.push("");
      lines.push(...statsLines);
    }
  }

  if (payload.note) {
    lines.push("");
    lines.push(`_${payload.note}_`);
  }

  const body = {
    content: lines.join("\n"),
  };

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch (err) {
    console.error("[discord] Failed to send Discord log", err);
    // Don't throw - fail gracefully
  }
}

