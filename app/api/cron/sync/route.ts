import { runScrapeRemotive } from "@/scripts/scrape-remotive";
import { runScrapeRemoteok } from "@/scripts/scrape-remoteok";
import { scrapeWWR } from "@/scripts/scrape-wwr";
import { runSyncAts } from "@/scripts/sync-ats";
import { runSyncRemoteokCompanies } from "@/scripts/sync-remoteok-companies-from-jobs";
import { runSyncRemotiveCompanies } from "@/scripts/sync-remotive-companies-from-jobs";
import { syncWwrCompanies } from "@/scripts/sync-wwr-companies-from-jobs";
import { isAuthorized, runStepSafe, type StepResult } from "../_helpers";

export const runtime = "nodejs";

async function runSyncPipeline(): Promise<StepResult[]> {
  const steps = [
    ["scrape-remotive", runScrapeRemotive],
    ["scrape-remoteok", runScrapeRemoteok],
    ["scrape-wwr", scrapeWWR],
    ["sync-ats", runSyncAts],
    ["sync-remoteok-companies", runSyncRemoteokCompanies],
    ["sync-remotive-companies", runSyncRemotiveCompanies],
    ["sync-wwr-companies", syncWwrCompanies],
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

  return new Response(JSON.stringify({ ok: allOk, results }), {
    status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
    headers: { "content-type": "application/json" },
  });
}

