import { runScrapeRemotive } from "@/scripts/scrape-remotive";
import { runScrapeRemoteok } from "@/scripts/scrape-remoteok";
import { scrapeWWR } from "@/scripts/scrape-wwr";
// import { syncHimalayas } from "@/scripts/sync-himalayas"; // Disabled
import { runSyncAts } from "@/scripts/sync-ats";
import { runSyncAshby } from "@/scripts/sync-ashby";
import { runSyncRecruitee } from "@/scripts/sync-recruitee";
import { runSyncGreenhouse } from "@/scripts/sync-greenhouse";
import { runSyncRemoteokCompanies } from "@/scripts/sync-remoteok-companies-from-jobs";
import { runSyncRemotiveCompanies } from "@/scripts/sync-remotive-companies-from-jobs";
import { syncWwrCompanies } from "@/scripts/sync-wwr-companies-from-jobs";
import { runRecalcOpenPositions } from "@/scripts/recalc-open-positions";
import { runEnrichJobs } from "@/scripts/enrich-jobs";
import { runEnrichCompanies } from "@/scripts/enrich-companies";
import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { isAuthorized, runStepSafe, runPingSitemap, sendCronSummaryToDiscord, type StepResult } from "../_helpers";

export const runtime = "nodejs";

async function runSyncPipeline(): Promise<StepResult[]> {
  const steps = [
    ["scrape-remotive", runScrapeRemotive],
    ["scrape-remoteok", runScrapeRemoteok],
    ["scrape-wwr", scrapeWWR],
    // ["sync-himalayas", syncHimalayas], // Disabled
    ["sync-ats", runSyncAts],
    ["sync-ashby", runSyncAshby],
    ["sync-recruitee", runSyncRecruitee],
    ["sync-greenhouse", runSyncGreenhouse],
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

async function runEnrichPipeline(): Promise<StepResult[]> {
  const steps = [
    ["enrich-jobs", runEnrichJobs],
    ["enrich-companies", runEnrichCompanies],
    ["enrich-company-domains", runEnrichCompanyDomains],
    ["sync-company-logos", runSyncCompanyLogos],
    ["recalc-open-positions", runRecalcOpenPositions],
    ["ping-sitemap", runPingSitemap],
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

  // Run both pipelines in sequence
  const syncResults = await runSyncPipeline();
  const enrichResults = await runEnrichPipeline();
  const results = [...syncResults, ...enrichResults];

  const allOk = results.every((r) => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/daily", results);

  return new Response(JSON.stringify({ ok: allOk, results }), {
    status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
    headers: { "content-type": "application/json" },
  });
}
