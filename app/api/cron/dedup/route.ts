import { runDeduplicateJobs } from "@/scripts/sync-ats";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const results: StepResult[] = [];

  const dedupResult = await runStepSafe("deduplicate-jobs", () => runDeduplicateJobs());
  results.push(dedupResult);

  const ok = results.every(r => r.ok);

  // Send Discord summary regardless of success or partial failure
  await sendCronSummaryToDiscord("cron/dedup", results);

  return new Response(
    JSON.stringify({ ok, results }),
    { status: ok ? 200 : 207, headers: { "Content-Type": "application/json" } }
  );
}

