import { runScrapeRemotive } from "@/scripts/scrape-remotive";
import { runSyncRemotiveCompanies } from "@/scripts/sync-remotive-companies-from-jobs";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";

export const runtime = "nodejs";

async function runRemotivePipeline(): Promise<StepResult[]> {
  const steps = [
    ["scrape-remotive", runScrapeRemotive],
    ["sync-remotive-companies", runSyncRemotiveCompanies],
  ] as const;

  const results: StepResult[] = [];
  for (const [name, fn] of steps) {
    const result = await runStepSafe(name, fn);
    results.push(result);
  }

  return results;
}

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/sync-remotive";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const results = await runRemotivePipeline();
    const allOk = results.every((r) => r.ok);
    const durationMs = Date.now() - startedAt;

    // Send Discord summary regardless of success or partial failure
    await sendCronSummaryToDiscord("cron/sync-remotive", results);
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: { durationMs, allOk },
    });

    return new Response(JSON.stringify({ ok: allOk, results }), {
      status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
      headers: { "content-type": "application/json" },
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

