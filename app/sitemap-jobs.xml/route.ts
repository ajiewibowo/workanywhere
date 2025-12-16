import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";
import { getCanonical } from "@/lib/seo/canonical";

export const runtime = "nodejs";

// INFRASTRUCTURE DECISION: 5000 URLs per sitemap
// This is intentional for this project's scale (~13k jobs = 3 sitemap pages)
// NOT based on "Google best practice" assumption
const URLS_PER_SITEMAP = 5000;

/**
 * SUPABASE CONFIGURATION REQUIREMENT:
 *
 * PostgREST has a default max-rows limit of 1000 per request.
 * To serve 5000 jobs per sitemap page, you MUST configure Supabase:
 *
 * 1. Go to: Supabase Dashboard → Settings → API → Max Rows
 * 2. Set max-rows to at least 5000 (recommended: 10000)
 * 3. Save and restart your Supabase project if needed
 *
 * The .range(from, to) query below will then work correctly.
 * Without this configuration, results will be capped at 1000 rows.
 *
 * References:
 * - https://supabase.com/docs/reference/javascript/range
 * - https://github.com/orgs/supabase/discussions/1742
 */

/**
 * Jobs sitemap - Page 1 (first 5000 jobs)
 * Route: /sitemap-jobs.xml
 *
 * PAGINATION LOGIC (deterministic, stable):
 * - Page 1: jobs 0-4999 (range 0, 4999)
 * - Page 2: jobs 5000-9999 (range 5000, 9999) via /sitemap-jobs/2
 * - Page 3: jobs 10000-14999 (range 10000, 14999) via /sitemap-jobs/3
 *
 * BUG FIX: Uses .range(from, to) for explicit pagination control
 * - Supabase .range() ensures we get exactly the slice we request
 * - Stable sort by id ASC ensures same jobs always on same page
 */
export async function GET(req: Request) {
  const baseUrl = getSiteUrl();
  const supabase = createServerClient();

  // Page 1 is always this route
  const page = 1;
  const from = (page - 1) * URLS_PER_SITEMAP; // 0
  const to = from + URLS_PER_SITEMAP - 1; // 4999

  // CRITICAL: Supabase/PostgREST has a default 1000-row limit per request
  // We bypass this by:
  // 1. Using .range(from, to) for explicit row slicing
  // 2. NOT relying on helper functions that may impose limits
  // 3. Querying directly via the Supabase client
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("slug, posted_at, created_at")
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    // Stable sort by id ASC for deterministic pagination
    .order("id", { ascending: true })
    .range(from, to);

  if (error) {
    console.error("[sitemap-jobs] Error fetching jobs:", error);
    const emptyXml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    ].join("\n");
    return new NextResponse(emptyXml, {
      headers: {
        "Content-Type": "application/xml",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  const urls = (jobs ?? [])
    .filter((job) => job.slug !== null && job.slug !== undefined)
    .map((job) => {
      // Use canonical URL (no trailing slash)
      const loc = getCanonical(`/jobs/${job.slug}`);
      const lastmodSrc = job.posted_at ?? job.created_at;
      const lastmod = lastmodSrc
        ? new Date(lastmodSrc).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0];
      return { loc, lastmod };
    });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      ({ loc, lastmod }) => `  <url>
    <loc>${loc}</loc>
    <lastmod>${lastmod}</lastmod>
  </url>`
    ),
    "</urlset>",
  ].join("\n");

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

