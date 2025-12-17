import { runEnrichCompanies } from "@/scripts/enrich-companies";
import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { runRecalcOpenPositions } from "@/scripts/recalc-open-positions";
import { runSyncNonAtsCompanies } from "@/scripts/sync-non-ats-companies-from-jobs";
import { isAuthorized, runStepSafe, runPingSitemap, sendCronSummaryToDiscord, type StepResult } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";

export const runtime = "nodejs";

// /api/cron/enrich → company enrichment + logos + recalc + sitemap (no job enrichment)
async function runEnrichPipeline(): Promise<StepResult[]> {
  const steps = [
    ["sync-non-ats-companies", runSyncNonAtsCompanies], // Backfill companies from non-ATS jobs first
    ["enrich-companies", () => runEnrichCompanies().then(() => {})],
    ["enrich-company-domains", runEnrichCompanyDomains],
    ["sync-company-logos", runSyncCompanyLogos],
    ["recalc-open-positions", runRecalcOpenPositions],
//    ["ping-sitemap", runPingSitemap],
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

  const route = "/api/cron/enrich";
  const startedAt = Date.now();

  await logCronToDiscord({ route, status: "START" });

  try {
    const results = await runEnrichPipeline();
    const allOk = results.every((r) => r.ok);
    const durationMs = Date.now() - startedAt;

    // Send Discord summary regardless of success or partial failure
    await sendCronSummaryToDiscord("cron/enrich", results);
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

