// scripts/healthcheck-jobs.ts
// Job detail page healthcheck script
// Usage: tsx scripts/healthcheck-jobs.ts or npm run healthcheck:jobs

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

// Known-good job slugs to test (edit these as needed)
const TEST_SLUGS = [
  "solution-engineer-expansion-melbourne-snowflake-remote",
  "business-systems-architect-financial-systems-stripe-Bengaluru",
  "expert-government-affairs-policy-remote-remote-emea",
  "growth-marketing-manager-creator-affiliate-figma-san-francisco-ca-new-york-ny-united-states",
  "manager-fraud-operations-ramp-remote",
];

const TIMEOUT_MS = 10000; // 10 seconds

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
      // Add redirect: 'follow' to handle redirects properly
      redirect: "follow",
    });

    clearTimeout(timeoutId);

    const success = response.ok; // 200-299 status codes

    return {
      slug,
      status: response.status,
      statusText: response.statusText,
      success,
    };
  } catch (error: unknown) {
    let errorMessage = "Unknown error";

    if (error instanceof Error) {
      if (error.name === "AbortError") {
        errorMessage = `Timeout after ${TIMEOUT_MS}ms`;
      } else {
        errorMessage = error.message;
      }
    }

    return {
      slug,
      status: null,
      statusText: "ERROR",
      success: false,
      error: errorMessage,
    };
  }
}

async function sendDiscordAlert(failedResults: HealthCheckResult[]): Promise<void> {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.log("ℹ️  DISCORD_WEBHOOK_URL not configured, skipping Discord alert");
    return;
  }

  const failureDetails = failedResults
    .map((result) => {
      const statusInfo = result.status
        ? `Status ${result.status}`
        : result.error || "Request failed";
      return `• \`${result.slug}\` → ${statusInfo}`;
    })
    .join("\n");

  const message = {
    content: `🚨 **Job Detail Healthcheck FAILED**\n\n**Failed pages (${failedResults.length}/${TEST_SLUGS.length}):**\n${failureDetails}\n\nPlease investigate the job detail pages immediately.`,
  };

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
    });

    if (!response.ok) {
      console.error(`Failed to send Discord alert: ${response.status} ${response.statusText}`);
    } else {
      console.log("✅ Discord alert sent successfully");
    }
  } catch (error) {
    console.error("Failed to send Discord alert:", error);
  }
}

async function runHealthcheck(): Promise<void> {
  console.log(`Starting healthcheck for ${TEST_SLUGS.length} job pages...\n`);

  const results = await Promise.all(TEST_SLUGS.map((slug) => checkJobPage(slug)));

  const healthyResults = results.filter((r) => r.success);
  const failedResults = results.filter((r) => !r.success);

  // Print individual results
  results.forEach((result) => {
    const icon = result.success ? "✅" : "❌";
    const statusInfo = result.status
      ? `${result.status} ${result.statusText}`
      : result.error || "Request failed";
    console.log(`${icon} ${result.slug} → ${statusInfo}`);
  });

  console.log(""); // Empty line

  // Summary
  if (failedResults.length === 0) {
    console.log(`✅ HEALTHCHECK OK: ${healthyResults.length}/${TEST_SLUGS.length} job pages returned 200`);
    process.exit(0);
  } else {
    console.error(`❌ HEALTHCHECK ERROR: ${failedResults.length}/${TEST_SLUGS.length} job pages failed`);
    console.error("\nFailed slugs:");
    failedResults.forEach((result) => {
      const statusInfo = result.status
        ? `Status ${result.status}`
        : result.error || "Request failed";
      console.error(`  - ${result.slug} (${statusInfo})`);
    });

    // Send Discord alert
    await sendDiscordAlert(failedResults);

    process.exit(1);
  }
}

// Run the healthcheck
runHealthcheck().catch((err) => {
  console.error("ERROR: Unexpected error during healthcheck");
  console.error(err);
  process.exit(1);
});
