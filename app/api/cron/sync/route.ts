import { runSyncAts } from "@/scripts/sync-ats";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";

export const runtime = "nodejs";

async function runSyncPipeline(): Promise<StepResult[]> {
  const steps = [
    ["sync-ats", runSyncAts],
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

  const results = await runSyncPipeline();
  const allOk = results.every((r) => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/sync", results);

  return new Response(JSON.stringify({ ok: allOk, results }), {
    status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
    headers: { "content-type": "application/json" },
  });
}

