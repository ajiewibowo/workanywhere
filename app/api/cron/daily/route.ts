import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";

export const runtime = "nodejs";

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/daily";
  const env = process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown";

  console.log(
    "[cron] /daily NOOP – heavy pipeline moved to granular cron routes."
  );

  try {
    await logCronToDiscord({
      route,
      status: "NOOP",
      env,
      meta: {
        message: "Daily cron is now a lightweight heartbeat only.",
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error("[cron] Failed to send Discord log for /daily NOOP", error);
    // Swallow the error so the endpoint still returns 200 OK
  }

  return NextResponse.json({
    ok: true,
    route,
    mode: "noop",
    env,
    timestamp: new Date().toISOString(),
  });
}
