// lib/discord-logger.ts

export type CronLogPayload = {
  route: string;
  status: "START" | "DONE" | "NOOP" | "ERROR";
  env?: string | null;
  meta?: Record<string, any>;
  errorMessage?: string;
};

export async function logCronToDiscord(payload: CronLogPayload) {
  const webhookUrl =
    process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn(
      "[discord] DISCORD_CRON_WEBHOOK_URL or DISCORD_WEBHOOK_URL not set. Skipping Discord log.",
      payload
    );
    return;
  }

  const env = process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown";

  const lines = [
    `🕒 Cron: \`${payload.route}\``,
    `Status: **${payload.status}**`,
    `Env: \`${env}\``,
  ];

  if (payload.errorMessage) {
    lines.push(`Error: \`${payload.errorMessage}\``);
  }

  if (payload.meta) {
    const metaJson =
      "```json\n" + JSON.stringify(payload.meta, null, 2) + "\n```";
    lines.push("Meta:", metaJson);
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

