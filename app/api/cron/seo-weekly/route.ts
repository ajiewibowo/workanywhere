import { isAuthorized } from "../_helpers";
import { runCanonicalCheck, runSeoHealthCheck } from "@/lib/seo-checks";

export const runtime = "nodejs";

async function sendToDiscord(message: string) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_SEO;

  if (!webhookUrl) {
    console.warn("[seo-weekly] DISCORD_WEBHOOK_SEO not set, skipping Discord notification");
    return;
  }

  try {
    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message }),
    });
  } catch (err) {
    console.error("[seo-weekly] Failed to send Discord notification", err);
  }
}

export async function GET(req: Request) {
  // Validate secret
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    console.log("[seo-weekly] Starting weekly SEO checks...");

    // Run both checks
    const canonical = await runCanonicalCheck();
    const seo = await runSeoHealthCheck();

    // Build summary for Discord
    const summaryLines = [
      "🧪 Weekly SEO Checks – WorkAnywhere.pro",
      "",
      `🔗 Canonical: ${canonical.success}/${canonical.total} OK`,
      `📊 SEO Health: ${seo.ok}/${seo.total} OK | warnings: ${seo.warnings} | errors: ${seo.errors}`,
    ];

    if (seo.errors > 0) {
      summaryLines.push("", "❌ Errors detected on:");
      summaryLines.push(
        ...seo.details
          .filter((d) => d.messages.some((m) => m.startsWith("ERROR")))
          .slice(0, 5)
          .map((d) => `- ${d.url}`)
      );
    } else if (seo.warnings > 0) {
      summaryLines.push("", "⚠️ Warnings on some URLs (top 5):");
      summaryLines.push(
        ...seo.details
          .filter((d) => d.messages.length > 0)
          .slice(0, 5)
          .map((d) => `- ${d.url}`)
      );
    } else {
      summaryLines.push("", "✅ All good, no warnings or errors.");
    }

    const summaryText = summaryLines.join("\n");

    // Send to Discord
    await sendToDiscord(summaryText);

    console.log("[seo-weekly] Weekly SEO checks completed successfully");

    return new Response("OK", { status: 200 });
  } catch (error) {
    console.error("[seo-weekly] Error running weekly SEO checks:", error);
    const errorMessage = error instanceof Error ? error.message : String(error);

    // Try to send error notification to Discord
    try {
      await sendToDiscord(
        `❌ Weekly SEO Checks – WorkAnywhere.pro\n\nError: ${errorMessage}`
      );
    } catch (discordErr) {
      console.error("[seo-weekly] Failed to send error notification to Discord", discordErr);
    }

    return new Response(`Error: ${errorMessage}`, { status: 500 });
  }
}

