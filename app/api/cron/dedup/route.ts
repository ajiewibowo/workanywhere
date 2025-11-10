import { runDeduplicateJobs } from "@/scripts/sync-ats";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/dedup";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const results: StepResult[] = [];

    const dedupResult = await runStepSafe("deduplicate-jobs", () => runDeduplicateJobs());
    results.push(dedupResult);

    const ok = results.every(r => r.ok);
    const durationMs = Date.now() - startedAt;

    // Send Discord summary regardless of success or partial failure
    await sendCronSummaryToDiscord("cron/dedup", results);
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: { durationMs, ok },
    });

    return new Response(
      JSON.stringify({ ok, results }),
      { status: ok ? 200 : 207, headers: { "Content-Type": "application/json" } }
    );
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

