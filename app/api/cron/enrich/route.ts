import { runEnrichCompanies } from "@/scripts/enrich-companies";
import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { runRecalcOpenPositions } from "@/scripts/recalc-open-positions";
import { isAuthorized, runStepSafe, runPingSitemap, sendCronSummaryToDiscord, type StepResult } from "../_helpers";

export const runtime = "nodejs";

// /api/cron/enrich → company enrichment + logos + recalc + sitemap (no job enrichment)
async function runEnrichPipeline(): Promise<StepResult[]> {
  const steps = [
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

  const results = await runEnrichPipeline();
  const allOk = results.every((r) => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/enrich", results);

  return new Response(JSON.stringify({ ok: allOk, results }), {
    status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
    headers: { "content-type": "application/json" },
  });
}

