import { runEnrichJobs } from "@/scripts/enrich-jobs";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";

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
    const results: StepResult[] = [];

    const enrichResult = await runStepSafe("enrich-jobs", () => runEnrichJobs());
    results.push(enrichResult);

    const ok = results.every((r) => r.ok);
    const durationMs = Date.now() - startedAt;

    // Send Discord summary regardless of success or partial failure
    await sendCronSummaryToDiscord("cron/enrich-jobs", results);
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: { durationMs, ok },
    });

    return new Response(JSON.stringify({ ok, results }), {
      status: ok ? 200 : 207,
      headers: { "Content-Type": "application/json" },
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

