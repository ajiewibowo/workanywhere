import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";

export const runtime = "nodejs";

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const steps = [
    ["enrich-company-domains", runEnrichCompanyDomains],
    ["sync-company-logos", runSyncCompanyLogos],
  ] as const;

  const results: StepResult[] = [];
  for (const [name, fn] of steps) {
    const result = await runStepSafe(name, fn);
    results.push(result);
  }

  const allOk = results.every((r) => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/weekly", results);

  return new Response(
    JSON.stringify({ ok: allOk, results }),
    {
      status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
      headers: { "content-type": "application/json" },
    }
  );
}
