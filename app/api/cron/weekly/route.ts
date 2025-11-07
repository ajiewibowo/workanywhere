import { runEnrichCompanyDomains } from "@/scripts/enrich-company-domains";
import { runSyncCompanyLogos } from "@/scripts/sync-company-logos-from-jobs";
import { sendDiscordAlert } from "@/lib/discord-alert";

export const runtime = "nodejs";

async function runStepSafe(name: string, fn: () => Promise<void>) {
  const started = Date.now();
  console.log(`[cron-weekly] ▶ ${name} START`);
  try {
    await fn();
    const ms = Date.now() - started;
    console.log(`[cron-weekly] ✅ ${name} DONE in ${ms}ms`);
    return { name, ok: true, duration: ms };
  } catch (err) {
    const ms = Date.now() - started;
    const errorMessage = (err as Error).message || String(err);
    console.error(
      `[cron-weekly] ❌ ${name} FAILED after ${ms}ms`,
      err
    );
    await sendDiscordAlert(name, errorMessage, ms);
    return {
      name,
      ok: false,
      duration: ms,
      error: errorMessage,
    };
  }
}

function verifyToken(request: Request): boolean {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("[cron-weekly] ❌ CRON_SECRET environment variable not set");
    return false;
  }

  // Check query string
  const url = new URL(request.url);
  const tokenFromQuery = url.searchParams.get("token");
  if (tokenFromQuery === cronSecret) {
    return true;
  }

  // Check Authorization header
  const authHeader = request.headers.get("Authorization");
  if (authHeader) {
    const match = authHeader.match(/^Bearer (.+)$/);
    if (match && match[1] === cronSecret) {
      return true;
    }
  }

  return false;
}

export async function GET(request: Request) {
  // Auth check
  if (!verifyToken(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const steps = [
    ["enrich-company-domains", runEnrichCompanyDomains],
    ["sync-company-logos", runSyncCompanyLogos],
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
