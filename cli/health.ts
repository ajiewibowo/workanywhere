// scripts/health.ts
// CLI script untuk health check (mirip dengan /api/cron/health)
// Usage: tsx scripts/health.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import { runStepSafe, sendCronSummaryToDiscord, type StepResult } from "@/app/api/cron/_helpers";
import { getSiteUrl } from "@/lib/site";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

/**
 * Fetch with retry, exponential backoff, and timeout safeguard
 * @param url The URL to fetch
 * @param options Fetch options (will be merged with default headers)
 * @param maxRetries Maximum number of retries (default: 4, total 5 attempts)
 * @returns Response object
 */
async function fetchWithRetry(
  url: string,
  options?: RequestInit,
  maxRetries = 4,
): Promise<Response> {
  const maxAttempts = maxRetries + 1;
  const delays = [0, 200, 500, 1000, 2000]; // exponential-ish backoff
  const TIMEOUT_MS = 8000;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
        headers: {
          ...(options?.headers ?? {}),
          "User-Agent": "WAPro-Healthcheck",
          "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        },
      });

      clearTimeout(timeoutId);

      // Retry on 429, 502, 503, 504
      if (response.status === 429) {
        console.error(`WAF/429 detected for ${url} (attempt ${attempt}/${maxAttempts})`);
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, delays[attempt] || 2000));
          continue;
        }
      } else if ([502, 503, 504].includes(response.status)) {
        console.error(`HTTP ${response.status} for ${url} (attempt ${attempt}/${maxAttempts})`);
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, delays[attempt] || 2000));
          continue;
        }
      }

      return response;
    } catch (error: unknown) {
      const err = error as Error;
      const isTimeout = err?.name === "AbortError";
      const isNetworkError = err?.message?.includes("fetch failed") || err?.message?.includes("network");

      if (isTimeout || isNetworkError) {
        console.error(`${isTimeout ? "Timeout" : "Network error"} for ${url} (attempt ${attempt}/${maxAttempts})`);
        if (attempt < maxAttempts) {
          await new Promise((resolve) => setTimeout(resolve, delays[attempt] || 2000));
          continue;
        }
      }

      // Non-retriable error
      throw error;
    }
  }

  throw new Error(`Failed to fetch ${url} after ${maxAttempts} attempts`);
}

async function checkSupabase(): Promise<void> {
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      `Missing Supabase env vars: ${!supabaseUrl ? "SUPABASE_URL" : ""} ${!serviceRoleKey ? "SUPABASE_SERVICE_ROLE_KEY" : ""}`.trim()
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  const { error } = await supabase
    .from("jobs")
    .select("id", { count: "exact", head: true })
    .limit(1);

  if (error) {
    throw new Error(`Supabase query failed: ${error.message}`);
  }
}

async function checkSitemap(): Promise<void> {
  const siteUrl = getSiteUrl();
  const sitemapUrl = `${siteUrl.replace(/\/$/, "")}/sitemap-index.xml`;

  const res = await fetchWithRetry(sitemapUrl);

  if (!res.ok) {
    if (res.status === 429) {
      console.error(`WAF/429 detected for ${sitemapUrl}`);
    }
    throw new Error(`Sitemap check failed: ${res.status} ${res.statusText}`);
  }
}

async function checkEnvironment(): Promise<void> {
  const missing: string[] = [];

  // Check SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL (at least one should exist)
  if (
    !process.env.SUPABASE_URL &&
    !process.env.NEXT_PUBLIC_SUPABASE_URL
  ) {
    missing.push("SUPABASE_URL or NEXT_PUBLIC_SUPABASE_URL");
  }

  // Check other required vars
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
    missing.push("SUPABASE_SERVICE_ROLE_KEY");
  }
  if (!process.env.DISCORD_WEBHOOK_URL) {
    missing.push("DISCORD_WEBHOOK_URL");
  }
  if (!process.env.OPENAI_API_KEY) {
    missing.push("OPENAI_API_KEY");
  }

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }
}

async function main() {
  const jobName = "health";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting health check...`);

  try {
    const results: StepResult[] = [];

    // Run Supabase check
    const supabaseResult = await runStepSafe("supabase", checkSupabase);
    results.push(supabaseResult);

    // Run sitemap check
    const sitemapResult = await runStepSafe("sitemap", checkSitemap);
    results.push(sitemapResult);

    // Run environment check
    const envResult = await runStepSafe("env", checkEnvironment);
    results.push(envResult);

    const ok = results.every((r) => r.ok);
    const durationMs = Date.now() - startedAt;

    // Print summary
    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    results.forEach(r => {
      const status = r.ok ? "✅" : "❌";
      const durationSeconds = (r.duration / 1000).toFixed(1);
      console.log(`[${jobName}]   ${r.name}: ${status} (${durationSeconds}s)`);
      if (r.error) {
        console.log(`[${jobName}]     Error: ${r.error}`);
      }
    });
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[${jobName}] ──────────────────────────────────────`);

    // Send Discord summary (using existing helper for consistency)
    await sendCronSummaryToDiscord("cron/health", results);

    // Send Discord log using sendCronDiscordLog helper
    const status: "success" | "warning" | "error" = ok ? "success" : "warning";
    await sendCronDiscordLog({
      job: jobName,
      status,
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        steps: results.length,
        success: results.filter(r => r.ok).length,
        failed: results.filter(r => !r.ok).length,
      },
    });

    if (!ok) {
      console.error(`[${jobName}] ⚠️  Some checks failed`);
      process.exit(1);
    }

    console.log(`[${jobName}] ✅ All health checks passed`);
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error(`[${jobName}] ❌ Error:`, error);

    // Send error to Discord
    await sendCronDiscordLog({
      job: jobName,
      status: "error",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[health] ❌ Unhandled error:", err);
  process.exit(1);
});

