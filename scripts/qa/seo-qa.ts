#!/usr/bin/env ts-node

/**
 * SEO QA SCRIPT — WA.pro
 * Production-grade checker for canonical, OG, JSON-LD, breadcrumbs, sitemap.
 *
 * Run: pnpm ts-node scripts/qa/seo-qa.ts
 */

import fetch from "node-fetch";
import chalk from "chalk";
import * as cheerio from "cheerio";

const BASE = "https://www.workanywhere.pro";

const TEST_URLS = [
  "/",
  "/remote-jobs/data-entry",
  "/companies",
  "/guides",
  "/definitions",
  "/jobs/account-executive-emea",
  "/companies/deel",
  "/guides/legit-remote-jobs",
];

const FAILS: string[] = [];

function logPass(msg: string) {
  console.log(chalk.green("✓ " + msg));
}

function logFail(msg: string) {
  console.log(chalk.red("✗ " + msg));
  FAILS.push(msg);
}

async function checkURL(url: string) {
  const full = BASE + url;

  console.log(chalk.blue(`\n--------------------------------------`));
  console.log(chalk.blue(`Testing: ${full}`));
  console.log(chalk.blue(`--------------------------------------`));

  let res;
  try {
    res = await fetch(full);
  } catch (e) {
    logFail("Fetch failed — cannot connect.");
    return;
  }

  if (res.status !== 200) {
    logFail(`Status ${res.status} (expected 200)`);
    return;
  } else {
    logPass(`Status 200 OK`);
  }

  const html = await res.text();
  const $ = cheerio.load(html);

  // --- Canonical ---
  const canonical = $('link[rel="canonical"]').attr("href");
  if (!canonical) logFail("Missing canonical tag");
  else if (!canonical.startsWith(BASE)) logFail("Canonical not absolute: " + canonical);
  else if (canonical.includes("?")) logFail("Canonical contains query params");
  else logPass("Canonical OK");

  // --- OG Image ---
  const ogImage = $('meta[property="og:image"]').attr("content");
  if (!ogImage) {
    logFail("Missing og:image");
  } else {
    try {
      const ogRes = await fetch(ogImage);
      if (ogRes.status === 200) logPass("OG image returns 200");
      else logFail("OG image invalid: " + ogRes.status);
    } catch {
      logFail("OG image fetch failed");
    }
  }

  // --- JSON-LD ---
  const jsonLdRaw = $('script[type="application/ld+json"]').html();
  const isDetailPage =
    url.startsWith("/jobs/") ||
    url.startsWith("/guides/") ||
    url.startsWith("/definitions/") ||
    url.startsWith("/companies/");

  if (isDetailPage && !jsonLdRaw) {
    logFail("Missing JSON-LD");
  } else if (!jsonLdRaw) {
    logPass("JSON-LD not required on this page");
  } else {
    try {
      const json = JSON.parse(jsonLdRaw);
      if (Array.isArray(json) ? json.length > 0 : Object.keys(json).length > 0) {
        logPass("JSON-LD exists");
      } else {
        logFail("JSON-LD empty");
      }
    } catch {
      logFail("JSON-LD invalid JSON");
    }
  }

  // --- Breadcrumbs ---
  const breadcrumbCount =
    $('[data-breadcrumb]').length ||
    $('nav[aria-label="Breadcrumb"]').length ||
    $('[data-testid="breadcrumbs"]').length;

  if (!isDetailPage) {
    logPass("Breadcrumbs not required on this page");
  } else if (breadcrumbCount >= 1) {
    logPass("Breadcrumbs found");
  } else {
    logFail("Breadcrumbs missing");
  }

  // --- Metadata title ---
  const title = $("title").text();
  if (!title) logFail("Missing <title>");
  else logPass("Title exists");

  // --- Description ---
  const desc = $('meta[name="description"]').attr("content");
  if (!desc) logFail("Missing meta description");
  else logPass("Meta description exists");
}

async function checkSitemap() {
  console.log(chalk.yellow("\n=== Checking SITEMAPS ==="));
  const index = `${BASE}/sitemap-index.xml`;

  try {
    const res = await fetch(index);
    if (res.status === 200) logPass("sitemap-index.xml OK");
    else logFail("sitemap-index not accessible");
  } catch {
    logFail("Failed to fetch sitemap-index");
  }
}

async function checkRobots() {
  console.log(chalk.yellow("\n=== Checking ROBOTS.TXT ==="));
  try {
    const res = await fetch(`${BASE}/robots.txt`);
    const txt = await res.text();

    if (txt.includes("Sitemap:")) logPass("Robots.txt contains Sitemap");
    else logFail("Robots missing Sitemap");

    if (txt.includes("Allow: /jobs")) logPass("Robots allow jobs");
    else logFail("Robots rule missing /jobs");

  } catch {
    logFail("Robots.txt fetch failed");
  }
}

(async function run() {
  console.log(chalk.bold("\n\n🚀 WA.PRO SEO QA CHECK STARTING...\n"));

  for (const url of TEST_URLS) {
    await checkURL(url);
  }

  await checkSitemap();
  await checkRobots();

  console.log(chalk.bold("\n\n===== FINAL REPORT ====="));

  if (FAILS.length === 0) {
    console.log(chalk.green("\nALL TESTS PASSED — SEO FOUNDATION SOLID 🎉🔥"));
  } else {
    console.log(chalk.red(`\n${FAILS.length} FAILURES DETECTED:`));
    FAILS.forEach(f => console.log(chalk.red(" - " + f)));
    console.log(chalk.red("\nFix required before Programmatic SEO v1."));
    process.exit(1);
  }

  console.log(chalk.green("\nSEO QA COMPLETE.\n"));
})();
