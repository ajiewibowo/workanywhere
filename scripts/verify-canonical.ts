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

// Daftar path penting yang mau dicek
// Silakan sesuaikan dengan struktur app/ yang ada di proyek
const pathsToCheck: string[] = [
  // Halaman utama
  "/",
  // Halaman listing
  "/companies",
  "/newsletter",
  // Halaman statis
  "/privacy",
  "/terms",
  "/disclaimer",
  // Halaman tools
  "/tools/remote-savings-calculator",
  "/tools/time-zone-overlap",
  // Contoh remote jobs (menggunakan slug yang umum ada di config)
  "/remote-jobs/javascript",
  "/remote-jobs/react",
  "/remote-jobs/developer",
  // Contoh job detail (slug ini mungkin tidak ada di production, tapi akan terlihat di log jika 404)
  // Jika ingin lebih akurat, bisa query dari DB untuk mendapatkan slug yang benar-benar ada
  "/jobs/senior-frontend-engineer-remote",
];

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
  console.log(`Checking ${pathsToCheck.length} paths...\n`);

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

