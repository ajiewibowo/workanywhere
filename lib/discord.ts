export async function postDiscord(webhook: string | undefined, content: string) {
  if (!webhook || !/^https?:\/\//i.test(webhook)) {
    console.warn('[discord] skipped: invalid webhook');
    return { skipped: true };
  }

  try {
    const res = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
    return { ok: res.ok };
  } catch (e) {
    console.error("[discord] post failed", e);
    return { ok: false, error: String(e) };
  }
}

/**
 * Send Discord message using default webhook
 * Wrapper around postDiscord for convenience
 */
export async function sendDiscordMessage(content: string) {
  const webhookUrl =
    process.env.DISCORD_CRON_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn('[discord] DISCORD_CRON_WEBHOOK_URL or DISCORD_WEBHOOK_URL not set, skipping Discord message');
    return { skipped: true };
  }

  return postDiscord(webhookUrl, content);
}
