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
import { buildCanonical } from "../lib/seo";
import * as cheerio from "cheerio";

const baseUrl = getSiteUrl();

/**
 * Fetches recent job slugs from the SEO jobs API endpoint
 * @param limit - Number of job slugs to fetch (default: 3)
 * @returns Array of job slugs
 */
async function fetchSeoJobSlugs(limit = 3): Promise<string[]> {
  try {
    const res = await fetch(`${baseUrl}/api/seo-jobs?limit=${limit}`, {
      headers: { "User-Agent": "WorkAnywhereSEO/1.0" },
      cache: "no-store",
    });

    if (!res.ok) {
      console.warn(`[verify-canonical] Failed to fetch SEO jobs: ${res.status} ${res.statusText}`);
      return [];
    }

    const data = await res.json();
    if (!data?.jobs?.length) return [];

    return data.jobs.map((j: any) => j.slug).filter(Boolean);
  } catch (err) {
    console.warn(`[verify-canonical] Error fetching SEO jobs:`, err);
    return [];
  }
}

function buildFullUrl(pathname: string): string {
  if (pathname.startsWith("http://") || pathname.startsWith("https://")) {
    return pathname;
  }
  if (!pathname || pathname === "/") {
    return baseUrl;
  }
  const normalized = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${baseUrl}${normalized}`;
}

interface CheckResult {
  pathname: string;
  url: string;
  status: "success" | "missing" | "mismatch" | "error";
  found?: string;
  expected: string;
  httpStatus?: number;
  error?: string;
}

async function checkCanonical(pathname: string): Promise<CheckResult> {
  const url = buildFullUrl(pathname);
  const expectedCanonical = buildCanonical(pathname);

  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        "User-Agent": "WorkAnywhere-Canonical-Verifier/1.0",
      },
    });

    if (!res.ok) {
      return {
        pathname,
        url,
        status: "error",
        expected: expectedCanonical,
        httpStatus: res.status,
        error: `${res.status} ${res.statusText}`,
      };
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    const canonicalInDom = $('link[rel="canonical"]').attr("href")?.trim();

    if (!canonicalInDom) {
      return {
        pathname,
        url,
        status: "missing",
        expected: expectedCanonical,
      };
    }

    if (canonicalInDom === expectedCanonical) {
      return {
        pathname,
        url,
        status: "success",
        found: canonicalInDom,
        expected: expectedCanonical,
      };
    }

    return {
      pathname,
      url,
      status: "mismatch",
      found: canonicalInDom,
      expected: expectedCanonical,
    };
  } catch (error) {
    return {
      pathname,
      url,
      status: "error",
      expected: expectedCanonical,
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

function formatResult(result: CheckResult): void {
  console.log(`\n🔍 Checking: ${result.url}`);

  switch (result.status) {
    case "success":
      console.log(`✅ Canonical OK → ${result.found}`);
      break;

    case "missing":
      console.warn(`⚠️  No <link rel="canonical"> found in DOM`);
      console.log(`   Expected: ${result.expected}`);
      break;

    case "mismatch":
      console.warn(`⚠️  Canonical mismatch:`);
      console.log(`   Found:    ${result.found}`);
      console.log(`   Expected: ${result.expected}`);
      break;

    case "error":
      console.error(`❌ Error: ${result.error || "Unknown error"}`);
      if (result.httpStatus) {
        console.error(`   HTTP Status: ${result.httpStatus}`);
      }
      console.log(`   Expected: ${result.expected}`);
      break;
  }
}

async function main() {
  console.log(`\n📋 Canonical Tag Verification`);
  console.log(`Base URL from getSiteUrl(): ${baseUrl}`);

  // Static paths tetap
  const staticPaths = [
    "/",
    "/companies",
    "/newsletter",
    "/privacy",
    "/terms",
    "/disclaimer",
    "/tools/remote-savings-calculator",
    "/tools/time-zone-overlap",
    "/remote-jobs/javascript",
    "/remote-jobs/react",
    "/remote-jobs/developer",
  ];

  // Fetch dynamic job slugs
  console.log(`Fetching recent job slugs...`);
  const jobSlugs = await fetchSeoJobSlugs(3);
  const jobPaths = jobSlugs.map((slug) => `/jobs/${slug}`);

  // Combine
  const pathsToCheck = [...staticPaths, ...jobPaths];

  console.log(`Checking ${pathsToCheck.length} paths (${staticPaths.length} static + ${jobPaths.length} dynamic jobs)...\n`);

  const results: CheckResult[] = [];

  for (const path of pathsToCheck) {
    // Jalankan sequential biar log rapi
    // eslint-disable-next-line no-await-in-loop
    const result = await checkCanonical(path);
    results.push(result);
    formatResult(result);

    // Small delay to avoid overwhelming the server
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  // Summary
  console.log(`\n\n📊 Summary:`);
  const successCount = results.filter((r) => r.status === "success").length;
  const missingCount = results.filter((r) => r.status === "missing").length;
  const mismatchCount = results.filter((r) => r.status === "mismatch").length;
  const errorCount = results.filter((r) => r.status === "error").length;

  console.log(`✅ Success: ${successCount}/${results.length}`);
  if (missingCount > 0) {
    console.log(`⚠️  Missing: ${missingCount}`);
  }
  if (mismatchCount > 0) {
    console.log(`⚠️  Mismatch: ${mismatchCount}`);
  }
  if (errorCount > 0) {
    console.log(`❌ Errors: ${errorCount}`);
  }

  // Exit with error code if there are issues
  if (missingCount > 0 || mismatchCount > 0 || errorCount > 0) {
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

