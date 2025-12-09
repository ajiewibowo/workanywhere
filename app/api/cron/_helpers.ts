import { sendDiscordAlert } from "@/lib/discord-alert";
import { postDiscord } from "@/lib/discord";

export interface StepResult {
  name: string;
  ok: boolean;
  duration: number;
  error?: string;
}

// User-Agent khusus supaya bisa dibypass di Vercel Firewall
const HEALTHCHECK_USER_AGENT = "WAPro-Healthcheck";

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
  const siteUrl =
    process.env.SITE_URL ??
    process.env.NEXT_PUBLIC_SITE_URL ??
    "https://www.workanywhere.pro";

  const sitemapUrl = `${siteUrl.replace(/\/$/, "")}/sitemap.xml`;

  console.log(`[cron] 🔍 Checking sitemap health at: ${sitemapUrl}`);

  const res = await fetch(sitemapUrl, {
    headers: {
      "User-Agent": HEALTHCHECK_USER_AGENT,
    },
    cache: "no-store",
  });

  if (res.ok) {
    console.log("[cron] ✅ Sitemap is reachable and returned a 2xx status.");
    return;
  }

  const body = await res.text().catch(() => "");
  const msg = `Sitemap health check failed: ${res.status} ${res.statusText} ${body.slice(
    0,
    200
  )}`;
  console.error("[cron] ❌ " + msg);
  throw new Error(msg);
}

export async function sendCronSummaryToDiscord(
  cronName: string,
  results: StepResult[]
) {
  try {
    const webhookUrl = process.env.DISCORD_WEBHOOK_AI_ARTICLES;
    if (!webhookUrl) {
      console.warn(
        "[cron] DISCORD_WEBHOOK_AI_ARTICLES not set, skipping Discord summary"
      );
      return;
    }

    const total = results.length;
    const successCount = results.filter((r) => r.ok).length;
    const failedCount = total - successCount;

    const allOk = failedCount === 0;
    const someFailed = failedCount > 0 && successCount > 0;
    const allFailed = failedCount === total && total > 0;

    const statusEmoji = allOk ? "✅" : someFailed ? "⚠️" : "❌";
    const title = `${statusEmoji} [${cronName}] ${
      allOk ? "OK" : someFailed ? "PARTIAL" : "FAILED"
    } (${successCount}/${total} steps OK)`;

    // Build a short list of step lines like:
    // • enrich-jobs: ✅ 111.7s
    // • ping-sitemap: ✅ 0.5s
    const lines = results.map((r) => {
      const stepStatus = r.ok ? "✅" : "❌";
      const durationSeconds =
        r.duration != null ? (r.duration / 1000).toFixed(1) + "s" : "n/a";
      const errorMsg = r.error ? ` — ${r.error}` : "";
      return `• ${r.name}: ${stepStatus} (${durationSeconds})${errorMsg}`;
    });

    const content = [title, ...lines].join("\n");

    await postDiscord(webhookUrl, content);
  } catch (err) {
    console.error("[cron] Failed to send Discord summary", err);
  }
}
