import { sendDiscordAlert } from "@/lib/discord-alert";

export interface StepResult {
  name: string;
  ok: boolean;
  duration: number;
  error?: string;
}

export function isAuthorized(req: Request): boolean {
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

export async function runStepSafe(
  name: string,
  fn: () => Promise<void>
): Promise<StepResult> {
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

export async function runPingSitemap(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(
        "https://www.google.com/ping?sitemap=https://workanywhere.pro/sitemap.xml"
      );
      if (!res.ok) {
        throw new Error(`Failed to ping Google sitemap: ${res.status}`);
      }
      console.log("✅ Pinged Google sitemap");
    } catch (err) {
      throw new Error(
        `Error pinging Google sitemap: ${err instanceof Error ? err.message : String(err)}`
      );
    }
  } else {
    console.log("[cron] ⏭️  Skipping sitemap ping (not in production)");
  }
}

