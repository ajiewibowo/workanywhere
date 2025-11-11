import { NextResponse } from "next/server";
import { runEnrichCompanies } from "@/scripts/enrich-companies";
import { isAuthorized } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/enrich-companies";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const summary = await runEnrichCompanies();

    const durationMs = Date.now() - startedAt;

    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        durationMs,
        enriched: summary.totalEnriched,
        skipped: summary.totalSkipped,
        inputTokens: summary.totalInputTokens,
        outputTokens: summary.totalOutputTokens,
        estCostUsd: summary.totalEstimatedCostUsd,
        batches: summary.batches,
      },
    });

    return NextResponse.json({
      ok: true,
      durationMs,
      summary,
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error("Error in enrich-companies cron:", error);

    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: {
        durationMs,
      },
    });

    return NextResponse.json(
      { ok: false, error: error?.message || "Unknown error" },
      { status: 500 }
    );
  }
}

