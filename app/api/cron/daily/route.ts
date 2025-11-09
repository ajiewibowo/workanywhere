import { runScrapeRemotive } from "@/scripts/scrape-remotive";
import { runScrapeRemoteok } from "@/scripts/scrape-remoteok";
import { scrapeWWR } from "@/scripts/scrape-wwr";
// import { syncHimalayas } from "@/scripts/sync-himalayas"; // Disabled
import { runSyncAts } from "@/scripts/sync-ats";
import { runSyncRemoteokCompanies } from "@/scripts/sync-remoteok-companies-from-jobs";
import { runSyncRemotiveCompanies } from "@/scripts/sync-remotive-companies-from-jobs";
import { syncWwrCompanies } from "@/scripts/sync-wwr-companies-from-jobs";
import { runRecalcOpenPositions } from "@/scripts/recalc-open-positions";
import { runEnrichJobs } from "@/scripts/enrich-jobs";
import { runEnrichCompanies } from "@/scripts/enrich-companies";
import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { sendDiscordAlert } from "@/lib/discord-alert";

export const runtime = "nodejs";

async function runStepSafe(name: string, fn: () => Promise<void>) {
  const started = Date.now();
  console.log(`[cron] ▶ ${name} START`);
  try {
    await fn();
    const ms = Date.now() - started;
    console.log(`[cron] ✅ ${name} DONE in ${ms}ms`);
    return { name, ok: true, duration: ms };
  } catch (err) {
    const ms = Date.now() - started;
    const errorMessage = (err as Error).message || String(err);
    console.error(`[cron] ❌ ${name} FAILED after ${ms}ms`, err);
    await sendDiscordAlert(name, errorMessage, ms);
    return { name, ok: false, duration: ms, error: errorMessage };
  }
}

function isAuthorized(req: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("[cron] ❌ CRON_SECRET environment variable not set");
    return false;
  }

  // Check query param: ?secret=<CRON_SECRET>
  const url = new URL(req.url);
  const secretFromQuery = url.searchParams.get("secret");
  if (secretFromQuery === cronSecret) {
    return true;
  }

  // Check Authorization header: Authorization: Bearer <CRON_SECRET>
  const authHeader = req.headers.get("Authorization");
  if (authHeader) {
    const match = authHeader.match(/^Bearer (.+)$/);
    if (match && match[1] === cronSecret) {
      return true;
    }
  }

  // Log unauthorized attempt
  console.warn("[cron] ⚠️ Unauthorized access attempt", {
    hasQuerySecret: !!secretFromQuery,
    hasAuthHeader: !!authHeader,
    url: req.url,
  });

  return false;
}

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const steps = [
    ["scrape-remotive", runScrapeRemotive],
    ["scrape-remoteok", runScrapeRemoteok],
    ["scrape-wwr", scrapeWWR],
    // ["sync-himalayas", syncHimalayas], // Disabled
    ["sync-ats", runSyncAts],
    ["sync-remoteok-companies", runSyncRemoteokCompanies],
    ["sync-remotive-companies", runSyncRemotiveCompanies],
    ["sync-wwr-companies", syncWwrCompanies],
    ["recalc-open-positions", runRecalcOpenPositions],
    ["enrich-companies", runEnrichCompanies],
    ["enrich-jobs", runEnrichJobs],
    ["enrich-company-domains", runEnrichCompanyDomains],
    ["sync-company-logos", runSyncCompanyLogos],
    // ["ping-sitemap", runPingSitemap] kalau sudah ada
  ] as const;

  const results = [];
  for (const [name, fn] of steps) {
    const result = await runStepSafe(name, fn);
    results.push(result);
  }

  const allOk = results.every((r) => r.ok);

  return new Response(
    JSON.stringify({ ok: allOk, results }),
    {
      status: allOk ? 200 : 207, // 207 Multi-Status: sebagian gagal
      headers: { "content-type": "application/json" },
    }
  );
}
