/**
 * SEO Foundation QA Check Script
 * 
 * Checks:
 * - Canonical exists on 50 random pages
 * - OG URLs return 200
 * - JSON-LD presence
 * - Breadcrumbs rendered on all types
 * - Sitemap-index accessible
 * - No duplicate canonical
 * 
 * Run via: pnpm ts-node scripts/qa/seo-check.ts
 */

import * as cheerio from "cheerio";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";

const baseUrl = getSiteUrl();

interface CheckResult {
  ok: boolean;
  message: string;
  details?: any;
}

interface PageCheckResult {
  url: string;
  canonicalOk: boolean;
  ogOk: boolean;
  jsonLdOk: boolean;
  breadcrumbsOk: boolean;
  canonical?: string;
  ogImage?: string;
  jsonLdCount?: number;
  breadcrumbsCount?: number;
  errors: string[];
}

/**
 * Fetch a URL and return the HTML
 */
async function fetchUrl(url: string): Promise<{ ok: boolean; html?: string; status?: number }> {
  try {
    const response = await fetch(url, {
      headers: {
        "User-Agent": "WorkAnywhere.pro SEO Checker",
      },
    });
    const html = await response.text();
    return {
      ok: response.ok,
      html,
      status: response.status,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
    };
  }
}

/**
 * Check if OG image URL returns 200
 */
async function checkOgImage(ogImageUrl: string): Promise<boolean> {
  try {
    const response = await fetch(ogImageUrl, {
      method: "HEAD",
      headers: {
        "User-Agent": "WorkAnywhere.pro SEO Checker",
      },
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Check a single page for SEO elements
 */
async function checkPage(url: string): Promise<PageCheckResult> {
  const result: PageCheckResult = {
    url,
    canonicalOk: false,
    ogOk: false,
    jsonLdOk: false,
    breadcrumbsOk: false,
    errors: [],
  };

  const { ok, html, status } = await fetchUrl(url);

  if (!ok || !html) {
    result.errors.push(`Failed to fetch: ${status || "network error"}`);
    return result;
  }

  const $ = cheerio.load(html);

  // Check canonical
  const canonical = $('link[rel="canonical"]').attr("href");
  if (canonical) {
    result.canonicalOk = true;
    result.canonical = canonical;
  } else {
    result.errors.push("Missing canonical tag");
  }

  // Check OG image
  const ogImage = $('meta[property="og:image"]').attr("content");
  if (ogImage) {
    result.ogImage = ogImage;
    const ogImageOk = await checkOgImage(ogImage);
    result.ogOk = ogImageOk;
    if (!ogImageOk) {
      result.errors.push(`OG image returns non-200: ${ogImage}`);
    }
  } else {
    result.errors.push("Missing og:image");
  }

  // Check JSON-LD
  const jsonLdScripts = $('script[type="application/ld+json"]');
  result.jsonLdCount = jsonLdScripts.length;
  result.jsonLdOk = jsonLdScripts.length > 0;
  if (jsonLdScripts.length === 0) {
    result.errors.push("Missing JSON-LD");
  }

  // Check breadcrumbs (look for nav with aria-label="Breadcrumb" or breadcrumb-like structure)
  const breadcrumbNav = $('nav[aria-label="Breadcrumb"]');
  const breadcrumbLinks = breadcrumbNav.find("a").length;
  result.breadcrumbsCount = breadcrumbLinks;
  result.breadcrumbsOk = breadcrumbLinks >= 2; // At least Home + current page
  if (breadcrumbLinks < 2) {
    result.errors.push("Missing or incomplete breadcrumbs");
  }

  return result;
}

/**
 * Get random sample of pages
 */
async function getRandomPages(count: number = 50): Promise<string[]> {
  const supabase = createServerClient();
  const pages: string[] = [];

  // Get random jobs
  const { data: jobs } = await supabase
    .from("jobs")
    .select("slug")
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .limit(count * 2);

  if (jobs && jobs.length > 0) {
    const shuffled = jobs.sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(count / 2, shuffled.length));
    pages.push(...selected.map((j) => `${baseUrl}/jobs/${j.slug}`));
  }

  // Get random companies
  const { data: companies } = await supabase
    .from("companies")
    .select("slug")
    .not("slug", "is", null)
    .neq("slug", "")
    .neq("slug", "unknown-company")
    .limit(count * 2);

  if (companies && companies.length > 0) {
    const shuffled = companies.sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(count / 4, shuffled.length));
    pages.push(...selected.map((c) => `${baseUrl}/companies/${c.slug}`));
  }

  // Add some static pages
  pages.push(
    `${baseUrl}/`,
    `${baseUrl}/jobs`,
    `${baseUrl}/companies`,
    `${baseUrl}/guides`,
    `${baseUrl}/definitions`
  );

  // Shuffle and return up to count
  return pages.sort(() => 0.5 - Math.random()).slice(0, count);
}

/**
 * Check sitemap index
 */
async function checkSitemapIndex(): Promise<CheckResult> {
  const url = `${baseUrl}/sitemap-index.xml`;
  const { ok, status } = await fetchUrl(url);

  if (!ok) {
    return {
      ok: false,
      message: `Sitemap index not accessible: ${status || "error"}`,
    };
  }

  return {
    ok: true,
    message: "Sitemap index accessible",
  };
}

/**
 * Check for duplicate canonicals
 */
async function checkDuplicateCanonicals(pages: PageCheckResult[]): Promise<CheckResult> {
  const canonicals = new Map<string, string[]>();

  pages.forEach((page) => {
    if (page.canonical) {
      const existing = canonicals.get(page.canonical) || [];
      existing.push(page.url);
      canonicals.set(page.canonical, existing);
    }
  });

  const duplicates: Array<{ canonical: string; urls: string[] }> = [];
  canonicals.forEach((urls, canonical) => {
    if (urls.length > 1) {
      duplicates.push({ canonical, urls });
    }
  });

  if (duplicates.length > 0) {
    return {
      ok: false,
      message: `Found ${duplicates.length} duplicate canonicals`,
      details: duplicates,
    };
  }

  return {
    ok: true,
    message: "No duplicate canonicals found",
  };
}

/**
 * Main check function
 */
async function main() {
  console.log("🔍 SEO Foundation QA Check\n");
  console.log(`Base URL: ${baseUrl}\n`);

  // Check sitemap index
  console.log("📋 Checking sitemap index...");
  const sitemapCheck = await checkSitemapIndex();
  console.log(sitemapCheck.ok ? "✅" : "❌", sitemapCheck.message);
  console.log();

  // Get random pages
  console.log("📄 Fetching random pages...");
  const pages = await getRandomPages(50);
  console.log(`Found ${pages.length} pages to check\n`);

  // Check each page
  console.log("🔍 Checking pages...\n");
  const results: PageCheckResult[] = [];
  let checked = 0;

  for (const pageUrl of pages) {
    checked++;
    process.stdout.write(`\rChecking ${checked}/${pages.length}...`);
    const result = await checkPage(pageUrl);
    results.push(result);
  }

  console.log("\n");

  // Summary
  const canonicalOk = results.filter((r) => r.canonicalOk).length;
  const ogOk = results.filter((r) => r.ogOk).length;
  const jsonLdOk = results.filter((r) => r.jsonLdOk).length;
  const breadcrumbsOk = results.filter((r) => r.breadcrumbsOk).length;

  console.log("📊 Summary:");
  console.log(`  Canonical: ${canonicalOk}/${results.length} (${Math.round((canonicalOk / results.length) * 100)}%)`);
  console.log(`  OG Images: ${ogOk}/${results.length} (${Math.round((ogOk / results.length) * 100)}%)`);
  console.log(`  JSON-LD: ${jsonLdOk}/${results.length} (${Math.round((jsonLdOk / results.length) * 100)}%)`);
  console.log(`  Breadcrumbs: ${breadcrumbsOk}/${results.length} (${Math.round((breadcrumbsOk / results.length) * 100)}%)`);
  console.log();

  // Check duplicates
  console.log("🔍 Checking for duplicate canonicals...");
  const duplicateCheck = await checkDuplicateCanonicals(results);
  console.log(duplicateCheck.ok ? "✅" : "❌", duplicateCheck.message);
  if (!duplicateCheck.ok && duplicateCheck.details) {
    console.log("  Duplicates found:");
    duplicateCheck.details.forEach((dup) => {
      console.log(`    ${dup.canonical}:`);
      dup.urls.forEach((url) => console.log(`      - ${url}`));
    });
  }
  console.log();

  // Show pages with errors
  const pagesWithErrors = results.filter((r) => r.errors.length > 0);
  if (pagesWithErrors.length > 0) {
    console.log(`⚠️  ${pagesWithErrors.length} pages with errors:\n`);
    pagesWithErrors.slice(0, 10).forEach((page) => {
      console.log(`  ${page.url}:`);
      page.errors.forEach((error) => console.log(`    - ${error}`));
    });
    if (pagesWithErrors.length > 10) {
      console.log(`  ... and ${pagesWithErrors.length - 10} more`);
    }
  }

  // Overall status
  const allChecksOk =
    sitemapCheck.ok &&
    duplicateCheck.ok &&
    canonicalOk === results.length &&
    ogOk === results.length &&
    jsonLdOk === results.length &&
    breadcrumbsOk === results.length;

  console.log("\n" + "=".repeat(50));
  if (allChecksOk) {
    console.log("✅ All SEO checks passed!");
    process.exit(0);
  } else {
    console.log("❌ Some SEO checks failed. Please review the results above.");
    process.exit(1);
  }
}

// Run if executed directly
if (require.main === module) {
  main().catch((error) => {
    console.error("Error running SEO check:", error);
    process.exit(1);
  });
}

export { checkPage, checkSitemapIndex, checkDuplicateCanonicals };

