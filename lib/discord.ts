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

