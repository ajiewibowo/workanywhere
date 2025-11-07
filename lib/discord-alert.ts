// lib/discord-alert.ts

export async function sendDiscordAlert(
  stepName: string,
  error: string,
  durationMs: number
) {
  const webhook = process.env.DISCORD_WEBHOOK_URL;

  if (!webhook) {
    console.warn("[alert] DISCORD_WEBHOOK_URL not set, skipping alert.");
    return;
  }

  const payload = {
    content: `⚠️ **[${stepName}] FAILED**\nError: ${error}\nDuration: ${durationMs}ms`,
  };

  try {
    await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    console.log(`[alert] Sent Discord alert for failed step: ${stepName}`);
  } catch (err) {
    console.error("[alert] Failed to send Discord alert:", err);
  }
}

