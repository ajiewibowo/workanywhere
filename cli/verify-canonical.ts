// Usage:
// Run: npm run verify:canonical
// or: npx tsx scripts/verify-canonical.ts
//
// This script verifies canonical tags on production URLs by:
// 1. Fetching HTML from production site
// 2. Parsing <link rel="canonical"> from <head>
// 3. Comparing with expected canonical URL using buildCanonical()

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getSiteUrl } from "../lib/site";
import { runCanonicalCheck } from "../lib/seo-checks";

const baseUrl = getSiteUrl();

function formatResult(detail: { url: string; ok: boolean; message?: string }): void {
  console.log(`\n🔍 Checking: ${detail.url}`);

  if (detail.ok) {
    console.log(`✅ Canonical OK → ${detail.message}`);
  } else {
    if (detail.message?.includes("Missing")) {
      console.warn(`⚠️  ${detail.message}`);
    } else if (detail.message?.includes("Mismatch")) {
      console.warn(`⚠️  Canonical mismatch:`);
      console.log(`   ${detail.message}`);
    } else {
      console.error(`❌ Error: ${detail.message || "Unknown error"}`);
    }
  }
}

async function main() {
  console.log(`\n📋 Canonical Tag Verification`);
  console.log(`Base URL from getSiteUrl(): ${baseUrl}`);

  const result = await runCanonicalCheck();

  console.log(`\nChecking ${result.total} paths...\n`);

  for (const detail of result.details) {
    formatResult(detail);
  }

  // Summary
  console.log(`\n\n📊 Summary:`);
  console.log(`✅ Success: ${result.success}/${result.total}`);

  const failedCount = result.total - result.success;
  if (failedCount > 0) {
    const missingCount = result.details.filter((d) => d.message?.includes("Missing")).length;
    const mismatchCount = result.details.filter((d) => d.message?.includes("Mismatch")).length;
    const errorCount = result.details.filter((d) => !d.ok && !d.message?.includes("Missing") && !d.message?.includes("Mismatch")).length;

    if (missingCount > 0) {
      console.log(`⚠️  Missing: ${missingCount}`);
    }
    if (mismatchCount > 0) {
      console.log(`⚠️  Mismatch: ${mismatchCount}`);
    }
    if (errorCount > 0) {
      console.log(`❌ Errors: ${errorCount}`);
    }
    console.log(`\n⚠️  Some canonical tags need attention.`);
    process.exit(1);
  } else {
    console.log(`\n✅ All canonical tags are correct!`);
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Unexpected error in verify-canonical script:", err);
  process.exit(1);
});

