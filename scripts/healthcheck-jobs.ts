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
dotenv.config({ path: ".env.local" });

const TEST_SLUGS = [
  "solution-engineer-expansion-melbourne-snowflake-remote",
  "business-systems-architect-financial-systems-stripe-Bengaluru",
  "expert-government-affairs-policy-remote-remote-emea",
  "growth-marketing-manager-creator-affiliate-figma-san-francisco-ca-new-york-ny-united-states",
  "manager-fraud-operations-ramp-remote",
];

const TIMEOUT_MS = 10000;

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

async function checkJobPage(slug: string): Promise<HealthCheckResult> {
  const url = `https://www.workanywhere.pro/jobs/${slug}`;

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const response = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
    });

    clearTimeout(timeoutId);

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

async function sendDiscordAlert(failed: HealthCheckResult[]): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.log("ℹ️ DISCORD_WEBHOOK_URL not configured — skipping alert");
    return;
  }

  const details = failed
    .map((r) => {
      const info = r.status ? `Status ${r.status}` : r.error || "Failed";
      return `• \`${r.slug}\` → ${info}`;
    })
    .join("\n");

  const payload = {
    content: `🚨 **Job Detail Healthcheck FAILED**\n\n**Failed pages (${failed.length}/${TEST_SLUGS.length}):**\n${details}\n\nPlease investigate.`,
  };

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
  console.log(`Starting healthcheck for ${TEST_SLUGS.length} job pages...\n`);

  const results = await Promise.all(TEST_SLUGS.map(checkJobPage));

  results.forEach((r) => {
    const icon = r.success ? "✅" : "❌";
    const info = r.status ? `${r.status} ${r.statusText}` : r.error;
    console.log(`${icon} ${r.slug} → ${info}`);
  });

  console.log("");

  const failed = results.filter((r) => !r.success);
  const ok = results.length - failed.length;

  if (failed.length === 0) {
    console.log(`✅ HEALTHCHECK OK: ${ok}/${TEST_SLUGS.length} pages healthy`);
    process.exit(0);
  }

  console.error(`❌ HEALTHCHECK ERROR: ${failed.length}/${TEST_SLUGS.length} pages unhealthy`);
  await sendDiscordAlert(failed);
  process.exit(1);
}

run().catch((err) => {
  console.error("Unexpected error:", err);
  process.exit(1);
});
