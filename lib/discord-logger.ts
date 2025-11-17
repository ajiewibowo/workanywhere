// lib/discord-logger.ts

export type CronLogPayload = {
  route: string;
  status: "START" | "DONE" | "NOOP" | "ERROR" | "WARN";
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

  // If meta.message exists, use it as the main content (for formatted messages like SEO weekly)
  if (payload.meta?.message) {
    lines.push("");
    lines.push(payload.meta.message);
    
    // Still include other meta fields if they exist (excluding message to avoid duplication)
    const { message, ...otherMeta } = payload.meta;
    if (Object.keys(otherMeta).length > 0) {
      const metaJson =
        "```json\n" + JSON.stringify(otherMeta, null, 2) + "\n```";
      lines.push("");
      lines.push("Additional data:", metaJson);
    }
  } else if (payload.meta) {
    // Default behavior: show meta as JSON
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

export async function logEnrichSummaryToDiscord(params: {
  mode: "cli" | "api";
  source: string;
  totalProcessed: number;
  totalSuccess: number;
  totalFailed: number;
  durationMs: number;
}) {
  const webhookUrl =
    process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn(
      "[discord] DISCORD_CRON_WEBHOOK_URL or DISCORD_WEBHOOK_URL not set. Skipping Discord log."
    );
    return;
  }

  const { mode, source, totalProcessed, totalSuccess, totalFailed, durationMs } =
    params;

  const durationSeconds = (durationMs / 1000).toFixed(1);
  const emoji = totalFailed === 0 ? "✅" : "⚠️";

  const lines = [
    `${emoji} [ENRICH-JOBS][${mode.toUpperCase()}] ${source}`,
    `Processed: ${totalProcessed}`,
    `Success: ${totalSuccess}`,
    `Failed: ${totalFailed}`,
    `Duration: ${durationSeconds}s`,
  ];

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

