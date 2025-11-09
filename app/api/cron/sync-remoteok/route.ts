import { runScrapeRemoteok } from "@/scripts/scrape-remoteok";
import { runSyncRemoteokCompanies } from "@/scripts/sync-remoteok-companies-from-jobs";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";

export const runtime = "nodejs";

async function runRemoteokPipeline(): Promise<StepResult[]> {
  const steps = [
    ["scrape-remoteok", runScrapeRemoteok],
    ["sync-remoteok-companies", runSyncRemoteokCompanies],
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

  const results = await runRemoteokPipeline();
  const allOk = results.every((r) => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/sync-remoteok", results);

  return new Response(JSON.stringify({ ok: allOk, results }), {
    status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
    headers: { "content-type": "application/json" },
  });
}

