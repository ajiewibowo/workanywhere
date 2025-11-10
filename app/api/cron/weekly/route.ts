import { NextResponse } from "next/server";
import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { isAuthorized, runStepSafe, sendCronSummaryToDiscord, type StepResult } from "../_helpers";
import { logCronToDiscord } from "@/lib/discord-logger";

export const runtime = "nodejs";

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const route = "/api/cron/weekly";
  const env = process.env.VERCEL_ENV || process.env.NODE_ENV || "unknown";
  const startedAt = Date.now();

  await logCronToDiscord({
    route,
    status: "START",
    meta: {
      timestamp: new Date().toISOString(),
    },
  });

  try {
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
    const durationMs = Date.now() - startedAt;

    // Send Discord summary regardless of success or partial failure
    await sendCronSummaryToDiscord("cron/weekly", results);
    await logCronToDiscord({
      route,
      status: "DONE",
      meta: {
        durationMs,
        timestamp: new Date().toISOString(),
        allOk,
      },
    });

    return NextResponse.json({
      ok: allOk,
      route,
      env,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs,
      results,
    }, {
      status: allOk ? 200 : 207, // 207 Multi-Status: partial failure
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    await logCronToDiscord({
      route,
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: {
        durationMs,
        timestamp: new Date().toISOString(),
      },
    });

    return NextResponse.json({
      ok: false,
      route,
      env,
      startedAt: new Date(startedAt).toISOString(),
      finishedAt: new Date().toISOString(),
      durationMs,
      error: error?.message || "Unknown error",
    }, {
      status: 500,
    });
  }
}
