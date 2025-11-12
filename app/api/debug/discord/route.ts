import { NextResponse } from "next/server";
import { postDiscord } from "@/lib/discord";
import { isAuthorized } from "@/app/api/cron/_helpers";

export async function GET(req: Request) {
  if (!isAuthorized(req))
    return NextResponse.json(
      { ok: false, error: "Unauthorized" },
      { status: 401 }
    );

  const url = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
  const res = await postDiscord(
    url,
    "🧪 Discord test ping from /api/debug/discord"
  );

  return NextResponse.json({ ok: true, url, res });
}
