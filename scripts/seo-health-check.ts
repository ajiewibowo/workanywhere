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
import { buildCanonical } from "../lib/seo";
import * as cheerio from "cheerio";

const baseUrl = getSiteUrl();

// Path statis yang selalu dicek
const staticPaths: string[] = [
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
  // Remote jobs
  "/remote-jobs/javascript",
  "/remote-jobs/react",
  "/remote-jobs/developer",
];

/**
 * Fetches recent job slugs from the SEO jobs API endpoint
 * @param limit - Number of job slugs to fetch (default: 3)
 * @returns Array of job slugs
 */
async function fetchSeoJobSlugs(limit = 3): Promise<string[]> {
  const url = `${baseUrl}/api/seo-jobs?limit=${limit}`;

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "WorkAnywhere-SEO-Health-Check/1.0",
      },
    });

    if (!res.ok) {
      console.warn(
        `[SEO-HEALTH] Failed to fetch SEO jobs: ${res.status} ${res.statusText}`
      );
      return [];
    }

    const data = await res.json();
    const jobs = Array.isArray(data?.jobs) ? data.jobs : [];

    return jobs
      .map((j: any) => j?.slug)
      .filter((slug: unknown): slug is string => typeof slug === "string" && slug.length > 0)
      .slice(0, limit);
  } catch (error) {
    console.error("[SEO-HEALTH] Error fetching SEO jobs:", error);
    return [];
  }
}

interface CheckResult {
  pathname: string;
  url: string;
  statusCode?: number;
  checks: {
    statusCode: { ok: boolean; message: string };
    canonical: { ok: boolean; warning: boolean; message: string };
    title: { ok: boolean; warning: boolean; message: string; length?: number };
    metaDescription: { ok: boolean; warning: boolean; message: string; length?: number };
    h1: { ok: boolean; warning: boolean; message: string; count?: number };
    ogTags: { ok: boolean; warning: boolean; message: string; missing?: string[] };
    jobPostingJsonLd: { ok: boolean; warning: boolean; message: string };
  };
  hasError: boolean;
  hasWarning: boolean;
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

function checkStatusCode(statusCode: number): { ok: boolean; message: string } {
  if (statusCode === 200) {
    return { ok: true, message: `${statusCode}` };
  }
  return { ok: false, message: `${statusCode} (expected 200)` };
}

function checkCanonical($: ReturnType<typeof cheerio.load>, pathname: string): {
  ok: boolean;
  warning: boolean;
  message: string;
} {
  const canonicalInDom = $('link[rel="canonical"]').attr("href")?.trim();
  const expectedCanonical = buildCanonical(pathname);

  if (!canonicalInDom) {
    return { ok: false, warning: true, message: "Missing canonical tag" };
  }

  if (canonicalInDom !== expectedCanonical) {
    return {
      ok: false,
      warning: false,
      message: `Mismatch: found "${canonicalInDom}", expected "${expectedCanonical}"`,
    };
  }

  return { ok: true, warning: false, message: "OK" };
}

function checkTitle($: ReturnType<typeof cheerio.load>): {
  ok: boolean;
  warning: boolean;
  message: string;
  length?: number;
} {
  const title = $("title").text().trim();
  const length = title.length;

  if (!title) {
    return { ok: false, warning: true, message: "Missing <title> tag" };
  }

  if (length > 70) {
    return {
      ok: true,
      warning: true,
      message: `${length} chars (recommended: ≤70)`,
      length,
    };
  }

  return { ok: true, warning: false, message: `${length} chars`, length };
}

function checkMetaDescription($: ReturnType<typeof cheerio.load>): {
  ok: boolean;
  warning: boolean;
  message: string;
  length?: number;
} {
  const desc = $('meta[name="description"]').attr("content")?.trim();
  const length = desc?.length || 0;

  if (!desc) {
    return { ok: false, warning: true, message: "Missing meta description" };
  }

  if (length < 50) {
    return {
      ok: true,
      warning: true,
      message: `${length} chars (recommended: 50-200)`,
      length,
    };
  }

  if (length > 200) {
    return {
      ok: true,
      warning: true,
      message: `${length} chars (recommended: 50-200)`,
      length,
    };
  }

  return { ok: true, warning: false, message: `${length} chars`, length };
}

function checkH1($: ReturnType<typeof cheerio.load>): {
  ok: boolean;
  warning: boolean;
  message: string;
  count?: number;
} {
  const h1Count = $("h1").length;

  if (h1Count === 0) {
    return { ok: false, warning: true, message: "Missing <h1> tag" };
  }

  if (h1Count > 1) {
    return {
      ok: true,
      warning: true,
      message: `${h1Count} found (recommended: 1)`,
      count: h1Count,
    };
  }

  return { ok: true, warning: false, message: `${h1Count}`, count: h1Count };
}

function checkOgTags($: ReturnType<typeof cheerio.load>): {
  ok: boolean;
  warning: boolean;
  message: string;
  missing?: string[];
} {
  const ogTitle = $('meta[property="og:title"]').attr("content")?.trim();
  const ogDescription = $('meta[property="og:description"]').attr("content")?.trim();
  const ogImage = $('meta[property="og:image"]').attr("content")?.trim();

  const missing: string[] = [];
  if (!ogTitle) missing.push("og:title");
  if (!ogDescription) missing.push("og:description");
  if (!ogImage) missing.push("og:image");

  if (missing.length > 0) {
    return {
      ok: false,
      warning: true,
      message: `Missing: ${missing.join(", ")}`,
      missing,
    };
  }

  return { ok: true, warning: false, message: "title/description/image OK" };
}

function checkJobPostingJsonLd($: ReturnType<typeof cheerio.load>, pathname: string): {
  ok: boolean;
  warning: boolean;
  message: string;
} {
  // Only check for job detail pages
  if (!pathname.includes("/jobs/")) {
    return { ok: true, warning: false, message: "N/A (not a job page)" };
  }

  const jsonLdScripts = $('script[type="application/ld+json"]');

  for (let i = 0; i < jsonLdScripts.length; i++) {
    const scriptContent = $(jsonLdScripts[i]).html();
    if (!scriptContent) continue;

    try {
      const jsonData = JSON.parse(scriptContent);
      // Handle both single objects and arrays
      const items = Array.isArray(jsonData) ? jsonData : [jsonData];

      for (const item of items) {
        if (item["@type"] === "JobPosting") {
          return { ok: true, warning: false, message: "Found" };
        }
      }
    } catch (error) {
      // Skip invalid JSON
      continue;
    }
  }

  return { ok: false, warning: true, message: "Missing JobPosting JSON-LD" };
}

async function checkSeoHealth(pathname: string): Promise<CheckResult> {
  const url = buildFullUrl(pathname);

  const result: CheckResult = {
    pathname,
    url,
    checks: {
      statusCode: { ok: false, message: "Not checked" },
      canonical: { ok: false, warning: false, message: "Not checked" },
      title: { ok: false, warning: false, message: "Not checked" },
      metaDescription: { ok: false, warning: false, message: "Not checked" },
      h1: { ok: false, warning: false, message: "Not checked" },
      ogTags: { ok: false, warning: false, message: "Not checked" },
      jobPostingJsonLd: { ok: false, warning: false, message: "Not checked" },
    },
    hasError: false,
    hasWarning: false,
  };

  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: {
        "User-Agent": "WorkAnywhere-SEO-Health-Check/1.0",
      },
    });

    result.statusCode = res.status;
    result.checks.statusCode = checkStatusCode(res.status);

    if (res.status !== 200) {
      result.hasError = true;
      return result; // Skip other checks if status is not 200
    }

    const html = await res.text();
    const $ = cheerio.load(html);

    // Run all checks
    result.checks.canonical = checkCanonical($, pathname);
    result.checks.title = checkTitle($);
    result.checks.metaDescription = checkMetaDescription($);
    result.checks.h1 = checkH1($);
    result.checks.ogTags = checkOgTags($);
    result.checks.jobPostingJsonLd = checkJobPostingJsonLd($, pathname);

    // Determine if there are errors or warnings
    const checks = result.checks;
    result.hasError =
      !checks.statusCode.ok ||
      (!checks.canonical.ok && !checks.canonical.warning) ||
      (!checks.title.ok && !checks.title.warning) ||
      (!checks.metaDescription.ok && !checks.metaDescription.warning) ||
      (!checks.h1.ok && !checks.h1.warning) ||
      (!checks.ogTags.ok && !checks.ogTags.warning) ||
      (!checks.jobPostingJsonLd.ok && !checks.jobPostingJsonLd.warning);

    result.hasWarning =
      checks.canonical.warning ||
      checks.title.warning ||
      checks.metaDescription.warning ||
      checks.h1.warning ||
      checks.ogTags.warning ||
      checks.jobPostingJsonLd.warning;
  } catch (error) {
    result.hasError = true;
    result.checks.statusCode = {
      ok: false,
      message: `Error: ${error instanceof Error ? error.message : String(error)}`,
    };
  }

  return result;
}

function formatResult(result: CheckResult): void {
  console.log(`\n🔍 URL: ${result.url}`);

  const checks = result.checks;

  // Status code
  if (checks.statusCode.ok) {
    console.log(`✅ Status: ${checks.statusCode.message}`);
  } else {
    console.log(`❌ Status: ${checks.statusCode.message}`);
  }

  // Skip other checks if status is not 200
  if (result.statusCode !== 200) {
    return;
  }

  // Canonical
  if (checks.canonical.ok) {
    console.log(`✅ Canonical: ${checks.canonical.message}`);
  } else if (checks.canonical.warning) {
    console.log(`⚠️  Canonical: ${checks.canonical.message}`);
  } else {
    console.log(`❌ Canonical: ${checks.canonical.message}`);
  }

  // Title
  if (checks.title.ok && !checks.title.warning) {
    console.log(`✅ Title: ${checks.title.message}`);
  } else if (checks.title.warning) {
    console.log(`⚠️  Title: ${checks.title.message}`);
  } else {
    console.log(`❌ Title: ${checks.title.message}`);
  }

  // Meta description
  if (checks.metaDescription.ok && !checks.metaDescription.warning) {
    console.log(`✅ Meta description: ${checks.metaDescription.message}`);
  } else if (checks.metaDescription.warning) {
    console.log(`⚠️  Meta description: ${checks.metaDescription.message}`);
  } else {
    console.log(`❌ Meta description: ${checks.metaDescription.message}`);
  }

  // H1
  if (checks.h1.ok && !checks.h1.warning) {
    console.log(`✅ H1: ${checks.h1.message}`);
  } else if (checks.h1.warning) {
    console.log(`⚠️  H1: ${checks.h1.message}`);
  } else {
    console.log(`❌ H1: ${checks.h1.message}`);
  }

  // OG tags
  if (checks.ogTags.ok && !checks.ogTags.warning) {
    console.log(`✅ OG tags: ${checks.ogTags.message}`);
  } else if (checks.ogTags.warning) {
    console.log(`⚠️  OG tags: ${checks.ogTags.message}`);
  } else {
    console.log(`❌ OG tags: ${checks.ogTags.message}`);
  }

  // JobPosting JSON-LD (only for job pages)
  if (result.pathname.includes("/jobs/")) {
    if (checks.jobPostingJsonLd.ok && !checks.jobPostingJsonLd.warning) {
      console.log(`✅ JobPosting JSON-LD: ${checks.jobPostingJsonLd.message}`);
    } else if (checks.jobPostingJsonLd.warning) {
      console.log(`⚠️  JobPosting JSON-LD: ${checks.jobPostingJsonLd.message}`);
    } else {
      console.log(`❌ JobPosting JSON-LD: ${checks.jobPostingJsonLd.message}`);
    }
  }
}

async function main() {
  console.log(`\n📋 SEO Health Check`);
  console.log(`Base URL from getSiteUrl(): ${baseUrl}`);

  // Fetch recent job slugs dynamically
  console.log(`Fetching recent job slugs...`);
  const jobSlugs = await fetchSeoJobSlugs(3);
  const jobPaths = jobSlugs.map((slug) => `/jobs/${slug}`);

  // Combine static paths with dynamic job paths
  const pathsToCheck = [...staticPaths, ...jobPaths];

  console.log(`Checking ${pathsToCheck.length} paths (${staticPaths.length} static + ${jobPaths.length} dynamic jobs)...\n`);

  const results: CheckResult[] = [];

  for (const path of pathsToCheck) {
    // eslint-disable-next-line no-await-in-loop
    const result = await checkSeoHealth(path);
    results.push(result);
    formatResult(result);

    // Small delay to avoid overwhelming the server
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  // Summary
  console.log(`\n\n📊 SEO Health Summary:`);
  const totalUrls = results.length;
  const okCount = results.filter((r) => !r.hasError && !r.hasWarning).length;
  const warningCount = results.filter((r) => r.hasWarning && !r.hasError).length;
  const errorCount = results.filter((r) => r.hasError).length;

  console.log(`URLs checked: ${totalUrls}`);
  console.log(`✅ OK: ${okCount}`);
  if (warningCount > 0) {
    console.log(`⚠️  With warnings: ${warningCount}`);
  }
  if (errorCount > 0) {
    console.log(`❌ With errors: ${errorCount}`);
  }

  // Exit with error code if there are errors
  if (errorCount > 0) {
    console.log(`\n❌ SEO health check failed. Please fix the errors above.`);
    process.exit(1);
  } else if (warningCount > 0) {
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

