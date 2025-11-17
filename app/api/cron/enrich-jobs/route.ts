import { runEnrichJobsLoop } from "@/scripts/enrich-jobs";
import { isAuthorized } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// /api/cron/enrich-jobs → job-level AI enrichment only
export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/enrich-jobs";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    // Read query params
    const { searchParams } = new URL(req.url);
    const batchSizeParam = searchParams.get("batchSize");
    const budgetMsParam = searchParams.get("budgetMs");
    const sourceParam = searchParams.get("source");

    const batchSize = batchSizeParam ? Math.min(parseInt(batchSizeParam, 10) || 50, 200) : 50;
    const budgetMs = budgetMsParam ? parseInt(budgetMsParam, 10) || 240_000 : 240_000;

    const sources =
      sourceParam && sourceParam.length > 0
        ? [sourceParam]
        : undefined;

    // Run enrichment loop
    const summary = await runEnrichJobsLoop({
      batchSize,
      budgetMs,
      sources,
    });

    const ok = summary.totalFailed === 0;

    // Log to Discord
    await logCronToDiscord({
      route,
      status: summary.totalFailed > 0 ? "WARN" : "DONE",
      meta: summary,
    });

    return NextResponse.json({
      ok,
      summary,
    });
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

