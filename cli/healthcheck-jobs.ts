// scripts/healthcheck-jobs.ts (v2)
// Job detail healthcheck - detects:
// - HTTP errors (404, 500, etc.)
// - Timeouts
// - 200 OK but "job not found" page rendered
//
// Usage:
//   pnpm healthcheck:jobs
//   tsx scripts/healthcheck-jobs.ts

import * as dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
dotenv.config({ path: ".env.local" });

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

const TIMEOUT_MS = 10000;
const FETCH_LIMIT = 20;            // banyaknya job yang diambil dari Supabase
const DEFAULT_SAMPLE_SIZE = 5;     // banyaknya job yang beneran dicek per run
const MAX_FAILED_TO_LIST = 10;     // maksimal failed jobs yang ditampilkan di Discord

// Slugs to exclude from healthcheck
const EXCLUDED_SLUGS = [
  "solution-engineer-expansion-melbourne-snowflake-remote",
  "business-systems-architect-financial-systems-stripe-bengaluru",
  "manager-fraud-operations-ramp-remote",
];

// Marker to detect a “not found” job page even with HTTP 200
const NOT_FOUND_MARKERS = [
  "Job not found",
  "This job is no longer available",
  "We couldn't find this job",
  "Sorry, this job does not exist",
  "Expired job posting",
  "No job found",
  // Tambahin marker spesifik dari WA.pro kalau perlu
];

interface HealthCheckResult {
  slug: string;
  status: number | null;
  statusText: string;
  success: boolean;
  error?: string;
}

/**
 * Parse --limit argument from CLI
 */
function getSampleSizeFromArgs(defaultValue: number): number {
  const limitArg = process.argv.find((arg) => arg.startsWith("--limit="));
  if (!limitArg) return defaultValue;
  const value = parseInt(limitArg.split("=")[1], 10);
  if (Number.isNaN(value) || value <= 0) return defaultValue;
  return value;
}

async function getTestSlugs(): Promise<string[]> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    console.error("❌ Missing Supabase environment variables");
    console.error("   Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY");
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Build query for active jobs with all possible filters
  // We'll try with all filters first, then fallback if columns don't exist
  let query = supabase
    .from("jobs")
    .select("slug")
    .not("slug", "is", null)
    .neq("slug", "");

  // Filter for active jobs (if status column exists)
  query = query.eq("status", "active");

  // Filter out deleted jobs (if deleted_at column exists)
  query = query.is("deleted_at", null);

  // Filter for jobs that haven't expired (if valid_until or expires_at exists)
  const now = new Date().toISOString();
  query = query.or(`valid_until.is.null,valid_until.gt.${now},expires_at.is.null,expires_at.gt.${now}`);

  // Order by posted_at desc to get recent jobs first
  query = query.order("posted_at", { ascending: false });

  // Fetch FETCH_LIMIT jobs (default: 20)
  let { data: jobs, error } = await query.limit(FETCH_LIMIT);

  // If error is due to missing columns, retry with minimal query
  if (error && (error.message.includes("column") || error.message.includes("does not exist"))) {
    console.log("⚠️  Some filter columns may not exist, retrying with basic filters...");
    
    // Retry with minimal query (only slug filters)
    const fallbackResult = await supabase
      .from("jobs")
      .select("slug")
      .not("slug", "is", null)
      .neq("slug", "")
      .order("posted_at", { ascending: false })
      .limit(FETCH_LIMIT);

    if (fallbackResult.error) {
      console.error("❌ Fallback query also failed:", fallbackResult.error.message);
      process.exit(1);
    }

    jobs = fallbackResult.data;
  } else if (error) {
    console.error("❌ Error fetching jobs from Supabase:", error.message);
    process.exit(1);
  }

  // Filter out excluded slugs and null/empty slugs
  const slugs = (jobs || [])
    .map((job: { slug: string }) => job.slug)
    .filter((slug: string | null): slug is string => Boolean(slug))
    .filter((slug: string) => !EXCLUDED_SLUGS.includes(slug));

  return slugs;
}

async function checkJobPage(slug: string): Promise<HealthCheckResult> {
  const url = `https://www.workanywhere.pro/jobs/${slug}`;

  try {
    const response = await fetchWithRetry(url, {
      redirect: "follow",
    });

    const status = response.status;
    const statusText = response.statusText;
    let bodyText = "";

    try {
      bodyText = await response.text();
    } catch {
      // body read failed is fine, treat empty as normal
      bodyText = "";
    }

    const httpSuccess = response.ok; // 200-299
    const bodyIndicatesNotFound = NOT_FOUND_MARKERS.some((m) =>
      bodyText.includes(m)
    );

    const success = httpSuccess && !bodyIndicatesNotFound;

    // Log non-ok status
    if (!response.ok) {
      console.error(`HTTP ${status} for ${url}`);
      if (status === 429) {
        console.error(`WAF/429 detected for ${url}`);
      }
    }

    return {
      slug,
      status,
      statusText: bodyIndicatesNotFound
        ? "Job Not Found (200)"
        : statusText,
      success,
      error: bodyIndicatesNotFound ? "Job page exists but shows Not Found" : undefined,
    };
  } catch (err: unknown) {
    let msg = "Unknown error";

    if (err instanceof Error) {
      if (err.name === "AbortError") msg = `Timeout after ${TIMEOUT_MS}ms`;
      else msg = err.message;
    }

    return {
      slug,
      status: null,
      statusText: "ERROR",
      success: false,
      error: msg,
    };
  }
}

async function sendDiscordAlert(failed: HealthCheckResult[], totalCount: number): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.log("ℹ️ DISCORD_WEBHOOK_URL not configured — skipping alert");
    return;
  }

  // Batasi jumlah failed jobs yang ditampilkan
  const failedToShow = failed.slice(0, MAX_FAILED_TO_LIST);

  const failedLines = failedToShow
    .map((r) => {
      const info = r.status ? `Status ${r.status}` : r.error || "Failed";
      return `• \`${r.slug}\` → ${info}`;
    })
    .join("\n");

  const extra =
    failed.length > MAX_FAILED_TO_LIST
      ? `\n...and ${failed.length - MAX_FAILED_TO_LIST} more`
      : "";

  const content = [
    "🚨 **Job Detail Healthcheck FAILED**",
    "",
    `**Unhealthy pages: ${failed.length}/${totalCount}**`,
    "",
    failedLines + extra,
    "",
    "Please investigate.",
  ]
    .filter(Boolean)
    .join("\n");

  const payload = { content };

  try {
    const res = await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      console.error(
        `❌ Failed to send Discord alert: ${res.status} ${res.statusText}`
      );
    } else {
      console.log("✅ Discord alert sent");
    }
  } catch (err) {
    console.error("❌ Discord webhook error:", err);
  }
}

async function run() {
  console.log("📋 Fetching active jobs from Supabase...\n");
  const allSlugs = await getTestSlugs();

  if (allSlugs.length === 0) {
    console.warn("⚠️  No active jobs found for healthcheck. Skipping.");
    process.exit(0);
  }

  // Tentukan sample size (default 5, atau dari --limit argument)
  const desiredSampleSize = getSampleSizeFromArgs(DEFAULT_SAMPLE_SIZE);
  const sampleSize = Math.min(desiredSampleSize, allSlugs.length);
  const jobsToCheck = allSlugs.slice(0, sampleSize);

  console.log(`✅ Found ${allSlugs.length} jobs, checking ${jobsToCheck.length} pages...\n`);

  const results = await Promise.all(jobsToCheck.map(checkJobPage));

  results.forEach((r) => {
    const icon = r.success ? "✅" : "❌";
    const info = r.status ? `${r.status} ${r.statusText}` : r.error;
    console.log(`${icon} ${r.slug} → ${info}`);
  });

  console.log("");

  const failed = results.filter((r) => !r.success);
  const ok = results.length - failed.length;

  if (failed.length === 0) {
    console.log(`✅ HEALTHCHECK OK: ${ok}/${jobsToCheck.length} pages healthy`);
    process.exit(0);
  }

  console.error(`❌ HEALTHCHECK ERROR: ${failed.length}/${jobsToCheck.length} pages unhealthy`);
  await sendDiscordAlert(failed, jobsToCheck.length);
  process.exit(1);
}

run().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
