/**
 * Shared SEO check functions used by both CLI scripts and API routes.
 * Refactored from scripts/verify-canonical.ts and scripts/seo-health-check.ts
 */

import { getSiteUrl } from "./site";
import { buildCanonical } from "./seo";
import * as cheerio from "cheerio";

const baseUrl = getSiteUrl();

// ────────────────────────────────────────────────────────────
// Vercel Bot Protection bypass helpers
// ────────────────────────────────────────────────────────────

const VERCEL_AUTOMATION_BYPASS_SECRET =
  process.env.VERCEL_AUTOMATION_BYPASS_SECRET;

if (!VERCEL_AUTOMATION_BYPASS_SECRET) {
  // Di local/dev ini wajar banget nggak ke-set.
  // Di production worker, sebaiknya DISET supaya nggak kepentok Vercel Bot Protection.
  console.warn(
    "[seo-checks] VERCEL_AUTOMATION_BYPASS_SECRET is not set – SEO checks may be blocked by Vercel Bot Protection in production."
  );
}

function buildSeoRequestHeaders(userAgent: string): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": userAgent,
  };

  if (VERCEL_AUTOMATION_BYPASS_SECRET) {
    headers["x-vercel-protection-bypass"] =
      VERCEL_AUTOMATION_BYPASS_SECRET;
  }

  return headers;
}

/**
 * Low-level fetch helper yang otomatis menambahkan:
 * - User-Agent khusus
 * - x-vercel-protection-bypass (kalau secret tersedia)
 */
async function fetchWithBypass(
  url: string,
  userAgent: string,
  init?: RequestInit
): Promise<Response> {
  const baseHeaders = buildSeoRequestHeaders(userAgent);
  const extraHeaders = (init?.headers || {}) as Record<string, string>;

  const res = await fetch(url, {
    redirect: "follow",
    ...init,
    headers: {
      ...extraHeaders,
      ...baseHeaders, // pastikan UA + bypass selalu menang
    },
  });

  return res;
}

export type CanonicalCheckResult = {
  total: number;
  success: number;
  details: { url: string; ok: boolean; message?: string }[];
};

export type SeoHealthResult = {
  total: number;
  ok: number;
  warnings: number;
  errors: number;
  details: {
    url: string;
    statusOk: boolean;
    canonicalOk: boolean;
    titleOk: boolean;
    descriptionOk: boolean;
    h1Ok: boolean;
    ogOk: boolean;
    jobPostingOk?: boolean;
    messages: string[]; // kumpulan warning / info
  }[];
};

/**
 * Fetches recent job slugs from the SEO jobs API endpoint
 */
async function fetchSeoJobSlugs(limit = 3): Promise<string[]> {
  try {
    const res = await fetchWithBypass(
      `${baseUrl}/api/seo-jobs?limit=${limit}`,
      "WorkAnywhereSEO/1.0",
      {
        cache: "no-store",
      }
    );

    if (!res.ok) {
      console.warn(
        `[seo-checks] Failed to fetch SEO jobs: ${res.status} ${res.statusText}`
      );
      return [];
    }

    const data = await res.json();
    if (!data?.jobs?.length) return [];

    return data.jobs.map((j: any) => j.slug).filter(Boolean);
  } catch (err) {
    console.warn(`[seo-checks] Error fetching SEO jobs:`, err);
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

/**
 * Runs canonical tag verification on production URLs
 */
export async function runCanonicalCheck(): Promise<CanonicalCheckResult> {
  // Static paths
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
  const jobSlugs = await fetchSeoJobSlugs(3);
  const jobPaths = jobSlugs.map((slug) => `/jobs/${slug}`);

  // Combine
  const pathsToCheck = [...staticPaths, ...jobPaths];

  const details: { url: string; ok: boolean; message?: string }[] = [];

  for (const pathname of pathsToCheck) {
    const url = buildFullUrl(pathname);
    const expectedCanonical = buildCanonical(pathname);

    try {
      const res = await fetchWithBypass(
        url,
        "WorkAnywhere-Canonical-Verifier/1.0"
      );

      if (!res.ok) {
        details.push({
          url,
          ok: false,
          message: `HTTP ${res.status}: ${res.statusText}`,
        });
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }

      const html = await res.text();
      const lower = html.toLowerCase();

      // Safety net kalau somehow masih kena bot protection
      if (
        lower.includes("bot protection") ||
        lower.includes("vercel bot protection")
      ) {
        details.push({
          url,
          ok: false,
          message: "Vercel Bot Protection page detected",
        });
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }

      const $ = cheerio.load(html);

      const canonicalInDom = $('link[rel="canonical"]').attr("href")?.trim();

      if (!canonicalInDom) {
        details.push({
          url,
          ok: false,
          message: `Missing canonical tag (expected: ${expectedCanonical})`,
        });
      } else if (canonicalInDom === expectedCanonical) {
        details.push({
          url,
          ok: true,
          message: `OK: ${canonicalInDom}`,
        });
      } else {
        details.push({
          url,
          ok: false,
          message: `Mismatch: found "${canonicalInDom}", expected "${expectedCanonical}"`,
        });
      }
    } catch (error) {
      details.push({
        url,
        ok: false,
        message: error instanceof Error ? error.message : String(error),
      });
    }

    // Small delay to avoid overwhelming the server
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  const success = details.filter((d) => d.ok).length;

  return {
    total: details.length,
    success,
    details,
  };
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
  const ogDescription = $('meta[property="og:description"]')
    .attr("content")
    ?.trim();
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

function checkJobPostingJsonLd(
  $: ReturnType<typeof cheerio.load>,
  pathname: string
): {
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

/**
 * Runs comprehensive SEO health checks on production URLs
 */
export async function runSeoHealthCheck(): Promise<SeoHealthResult> {
  // Static paths
  const staticPaths: string[] = [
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
  const jobSlugs = await fetchSeoJobSlugs(3);
  const jobPaths = jobSlugs.map((slug) => `/jobs/${slug}`);

  // Combine
  const pathsToCheck = [...staticPaths, ...jobPaths];

  const details: SeoHealthResult["details"] = [];

  for (const pathname of pathsToCheck) {
    const url = buildFullUrl(pathname);

    const detail: SeoHealthResult["details"][0] = {
      url,
      statusOk: false,
      canonicalOk: false,
      titleOk: false,
      descriptionOk: false,
      h1Ok: false,
      ogOk: false,
      messages: [],
    };

    try {
      const res = await fetchWithBypass(
        url,
        "WorkAnywhere-SEO-Health-Check/1.0"
      );

      const statusCheck = checkStatusCode(res.status);
      detail.statusOk = statusCheck.ok;
      if (!statusCheck.ok) {
        detail.messages.push(`ERROR: Status ${statusCheck.message}`);
      }

      if (res.status !== 200) {
        // Skip other checks if status is not 200
        details.push(detail);
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }

      const html = await res.text();
      const htmlLower = html.toLowerCase();

      // Safety net kalau tetep kena halaman Bot Protection
      if (
        htmlLower.includes("bot protection") ||
        htmlLower.includes("vercel bot protection")
      ) {
        detail.messages.push(
          "ERROR: Vercel Bot Protection page detected"
        );
        details.push(detail);
        await new Promise((resolve) => setTimeout(resolve, 500));
        continue;
      }

      const $ = cheerio.load(html);

      // Run all checks
      const canonicalCheck = checkCanonical($, pathname);
      detail.canonicalOk = canonicalCheck.ok;
      if (!canonicalCheck.ok) {
        detail.messages.push(
          canonicalCheck.warning
            ? `WARNING: Canonical ${canonicalCheck.message}`
            : `ERROR: Canonical ${canonicalCheck.message}`
        );
      }

      const titleCheck = checkTitle($);
      detail.titleOk = titleCheck.ok;
      if (!titleCheck.ok || titleCheck.warning) {
        detail.messages.push(
          titleCheck.warning
            ? `WARNING: Title ${titleCheck.message}`
            : `ERROR: Title ${titleCheck.message}`
        );
      }

      const descCheck = checkMetaDescription($);
      detail.descriptionOk = descCheck.ok;
      if (!descCheck.ok || descCheck.warning) {
        detail.messages.push(
          descCheck.warning
            ? `WARNING: Description ${descCheck.message}`
            : `ERROR: Description ${descCheck.message}`
        );
      }

      const h1Check = checkH1($);
      detail.h1Ok = h1Check.ok;
      if (!h1Check.ok || h1Check.warning) {
        detail.messages.push(
          h1Check.warning
            ? `WARNING: H1 ${h1Check.message}`
            : `ERROR: H1 ${h1Check.message}`
        );
      }

      const ogCheck = checkOgTags($);
      detail.ogOk = ogCheck.ok;
      if (!ogCheck.ok || ogCheck.warning) {
        detail.messages.push(
          ogCheck.warning
            ? `WARNING: OG tags ${ogCheck.message}`
            : `ERROR: OG tags ${ogCheck.message}`
        );
      }

      if (pathname.includes("/jobs/")) {
        const jobPostingCheck = checkJobPostingJsonLd($, pathname);
        detail.jobPostingOk = jobPostingCheck.ok;
        if (!jobPostingCheck.ok || jobPostingCheck.warning) {
          detail.messages.push(
            jobPostingCheck.warning
              ? `WARNING: JobPosting JSON-LD ${jobPostingCheck.message}`
              : `ERROR: JobPosting JSON-LD ${jobPostingCheck.message}`
          );
        }
      }
    } catch (error) {
      detail.statusOk = false;
      detail.messages.push(
        `ERROR: ${error instanceof Error ? error.message : String(error)}`
      );
    }

    details.push(detail);

    // Small delay to avoid overwhelming the server
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  // Calculate summary stats
  const ok = details.filter((d) => {
    const hasError = d.messages.some((m) => m.startsWith("ERROR"));
    const hasWarning = d.messages.some((m) => m.startsWith("WARNING"));
    return !hasError && !hasWarning;
  }).length;

  const warnings = details.filter((d) => {
    const hasError = d.messages.some((m) => m.startsWith("ERROR"));
    const hasWarning = d.messages.some((m) => m.startsWith("WARNING"));
    return hasWarning && !hasError;
  }).length;

  const errors = details.filter((d) => {
    return d.messages.some((m) => m.startsWith("ERROR"));
  }).length;

  return {
    total: details.length,
    ok,
    warnings,
    errors,
    details,
  };
}
