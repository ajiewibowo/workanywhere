// Usage:
// Run: npm run seo:health
// or: npx tsx scripts/seo-health-check.ts
//
// This script performs comprehensive SEO health checks on production URLs:
// - HTTP status code
// - Canonical tag
// - Title tag
// - Meta description
// - H1 tags
// - Open Graph tags
// - JobPosting JSON-LD (for job detail pages)

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getSiteUrl } from "../lib/site";
import { runSeoHealthCheck } from "../lib/seo-checks";

const baseUrl = getSiteUrl();

function formatResult(detail: {
  url: string;
  statusOk: boolean;
  canonicalOk: boolean;
  titleOk: boolean;
  descriptionOk: boolean;
  h1Ok: boolean;
  ogOk: boolean;
  jobPostingOk?: boolean;
  messages: string[];
}): void {
  console.log(`\n🔍 URL: ${detail.url}`);

  // Status code
  if (detail.statusOk) {
    console.log(`✅ Status: 200`);
  } else {
    const statusMsg = detail.messages.find((m) => m.includes("Status"));
    console.log(`❌ Status: ${statusMsg || "Error"}`);
  }

  // Skip other checks if status is not OK
  if (!detail.statusOk) {
    return;
  }

  // Canonical
  const canonicalMsg = detail.messages.find((m) => m.includes("Canonical"));
  if (detail.canonicalOk && !canonicalMsg) {
    console.log(`✅ Canonical: OK`);
  } else if (canonicalMsg) {
    const isWarning = canonicalMsg.startsWith("WARNING");
    console.log(`${isWarning ? "⚠️" : "❌"} Canonical: ${canonicalMsg.replace(/^(WARNING|ERROR): Canonical /, "")}`);
  }

  // Title
  const titleMsg = detail.messages.find((m) => m.includes("Title"));
  if (detail.titleOk && !titleMsg) {
    console.log(`✅ Title: OK`);
  } else if (titleMsg) {
    const isWarning = titleMsg.startsWith("WARNING");
    console.log(`${isWarning ? "⚠️" : "❌"} Title: ${titleMsg.replace(/^(WARNING|ERROR): Title /, "")}`);
  }

  // Meta description
  const descMsg = detail.messages.find((m) => m.includes("Description"));
  if (detail.descriptionOk && !descMsg) {
    console.log(`✅ Meta description: OK`);
  } else if (descMsg) {
    const isWarning = descMsg.startsWith("WARNING");
    console.log(`${isWarning ? "⚠️" : "❌"} Meta description: ${descMsg.replace(/^(WARNING|ERROR): Description /, "")}`);
  }

  // H1
  const h1Msg = detail.messages.find((m) => m.includes("H1"));
  if (detail.h1Ok && !h1Msg) {
    console.log(`✅ H1: OK`);
  } else if (h1Msg) {
    const isWarning = h1Msg.startsWith("WARNING");
    console.log(`${isWarning ? "⚠️" : "❌"} H1: ${h1Msg.replace(/^(WARNING|ERROR): H1 /, "")}`);
  }

  // OG tags
  const ogMsg = detail.messages.find((m) => m.includes("OG tags"));
  if (detail.ogOk && !ogMsg) {
    console.log(`✅ OG tags: title/description/image OK`);
  } else if (ogMsg) {
    const isWarning = ogMsg.startsWith("WARNING");
    console.log(`${isWarning ? "⚠️" : "❌"} OG tags: ${ogMsg.replace(/^(WARNING|ERROR): OG tags /, "")}`);
  }

  // JobPosting JSON-LD (only for job pages)
  if (detail.url.includes("/jobs/")) {
    const jobPostingMsg = detail.messages.find((m) => m.includes("JobPosting"));
    if (detail.jobPostingOk && !jobPostingMsg) {
      console.log(`✅ JobPosting JSON-LD: Found`);
    } else if (jobPostingMsg) {
      const isWarning = jobPostingMsg.startsWith("WARNING");
      console.log(`${isWarning ? "⚠️" : "❌"} JobPosting JSON-LD: ${jobPostingMsg.replace(/^(WARNING|ERROR): JobPosting JSON-LD /, "")}`);
    }
  }
}

async function main() {
  console.log(`\n📋 SEO Health Check`);
  console.log(`Base URL from getSiteUrl(): ${baseUrl}`);

  const result = await runSeoHealthCheck();

  console.log(`Checking ${result.total} paths...\n`);

  for (const detail of result.details) {
    formatResult(detail);
  }

  // Summary
  console.log(`\n\n📊 SEO Health Summary:`);
  console.log(`URLs checked: ${result.total}`);
  console.log(`✅ OK: ${result.ok}`);
  if (result.warnings > 0) {
    console.log(`⚠️  With warnings: ${result.warnings}`);
  }
  if (result.errors > 0) {
    console.log(`❌ With errors: ${result.errors}`);
  }

  // Exit with error code if there are errors
  if (result.errors > 0) {
    console.log(`\n❌ SEO health check failed. Please fix the errors above.`);
    process.exit(1);
  } else if (result.warnings > 0) {
    console.log(`\n⚠️  SEO health check completed with warnings.`);
    process.exit(0);
  } else {
    console.log(`\n✅ All SEO checks passed!`);
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Unexpected error in seo-health-check script:", err);
  process.exit(1);
});

