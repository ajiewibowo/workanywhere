import { runEnrichJobs } from "@/scripts/enrich-jobs";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";

export const runtime = "nodejs";

// /api/cron/enrich-jobs → job-level AI enrichment only
export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const results: StepResult[] = [];

  const enrichResult = await runStepSafe("enrich-jobs", () => runEnrichJobs());
  results.push(enrichResult);

  const ok = results.every((r) => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/enrich-jobs", results);

  return new Response(JSON.stringify({ ok, results }), {
    status: ok ? 200 : 207,
    headers: { "Content-Type": "application/json" },
  });
}

