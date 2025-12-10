// lib/programmatic/utils/discord-webhook.ts
"use server";

/**
 * Simple Discord webhook sender
 * Dipakai untuk kirim summary cron enrichment.
 *
 * Env var:
 * - DISCORD_CRON_WEBHOOK=https://discord.com/api/webhooks/....
 */

export async function sendDiscordCronReport(message: string): Promise<void> {
  const webhookUrl = process.env.DISCORD_CRON_WEBHOOK;

  if (!webhookUrl) {
    console.warn("[DISCORD_CRON] DISCORD_CRON_WEBHOOK not set, skipping report");
    return;
  }

  const trimmed = message.length > 1900 ? message.slice(0, 1900) + "…" : message;

  try {
    // Node 18+ / Next.js sudah punya fetch bawaan
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: trimmed }),
    });
  } catch (err) {
    console.error("[DISCORD_CRON] Failed to send report", err);
  }
}
