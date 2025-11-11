import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase-client";
import { recalcOpenPositions } from "@/lib/recalc-open-positions";
import { logCronToDiscord } from "@/lib/discord-logger";
import { isAuthorized } from "../_helpers";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/recalc-open-positions";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const supabase = getSupabaseAdmin();
    const result = await recalcOpenPositions(supabase);

    const durationMs = Date.now() - startedAt;

    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        durationMs,
        ...result,
      },
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: { durationMs },
    });
    throw error;
  }
}
