import { isAuthorized } from "../_helpers";
import { runRecalcOpenPositions } from "@/scripts/recalc-open-positions";

export const runtime = "nodejs";

async function sendDiscordAlert(error: Error, details: any): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_SEO;

  if (!webhookUrl) {
    console.warn("[recalc-open-positions] DISCORD_WEBHOOK_SEO not set, skipping Discord alert");
    return;
  }

  try {
    const errorDetails = JSON.stringify(details, null, 2).slice(0, 1000);
    const message = `❌ [recalc-open-positions] failed

Error: ${error.message}

Details: ${errorDetails}`;

    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message }),
    });
    console.log("[recalc-open-positions] Sent Discord alert");
  } catch (err) {
    console.error("[recalc-open-positions] Failed to send Discord alert:", err);
  }
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  console.log("[recalc-open-positions] START");

  try {
    await runRecalcOpenPositions();
    
    console.log("[recalc-open-positions] DONE");
    
    return new Response(
      JSON.stringify({ ok: true }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (error: any) {
    const errorMessage = error?.message || "Unknown error";
    const errorDetails = error || {};
    
    // Log full error details to console
    console.error("[recalc-open-positions] FAILED");
    console.error("Error details:", JSON.stringify(errorDetails, null, 2));
    
    // Send Discord alert
    await sendDiscordAlert(
      error instanceof Error ? error : new Error(errorMessage),
      errorDetails
    );
    
    return new Response(
      JSON.stringify({
        ok: false,
        error: errorMessage,
        details: errorDetails,
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

