import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { remoteJobsConfig } from "@/lib/remoteJobsConfig";
import { createServerClient } from "@/lib/supabase/server";
import { DEFAULT_CATEGORY_PAGE_SIZE } from "@/lib/pagination";
import {
  chunkArray,
  MAX_URLS_PER_SITEMAP,
  getChunkingInfo,
} from "@/lib/sitemap-chunking";

export const runtime = "nodejs";

// Enterprise chunking support - prepares for future scalability
const { needsChunking } = getChunkingInfo(
  remoteJobsConfig.length,
  MAX_URLS_PER_SITEMAP,
);

export async function GET() {
  const baseUrl = getSiteUrl();
  const lastmod = new Date().toISOString();

  // Supabase server client (no auth, purely public data)
  const supabase = createServerClient();

  const slugsToProcess = needsChunking
    ? chunkArray(remoteJobsConfig, MAX_URLS_PER_SITEMAP)[0] // First chunk only for now
    : remoteJobsConfig;

  // Fetch job counts for all remote-jobs slugs in parallel for better performance
  const remoteJobsCountPromises = slugsToProcess.map(async (config) => {
    // Use the EXACT same filter as the remote-jobs page:
    // - .from("jobs")
    // - Build filters based on config keywords
    // - title patterns + skills array filters
    // - Same duplicate filter logic

    const titleFilters = config.keywords.map(
      (keyword) => `title.ilike.%${keyword}%`
    );
    const skillsFilters = config.keywords.map(
      (keyword) => `skills.cs.{${keyword}}`
    );

    // Combine all filters
    const allFilters = [...titleFilters, ...skillsFilters];

    // Build query with EXACT same filters as remote-jobs-category-root-page.tsx
    let query = supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

    // Apply keyword filters
    if (allFilters.length > 0) {
      query = query.or(allFilters.join(","));
    }

    const { count, error } = await query;

    // Fallback to 0 if error occurs
    const jobCount = !error && typeof count === "number" ? count : 0;

    return { slug: config.slug, jobCount };
  });

  // Wait for all counts to complete in parallel
  const remoteJobsCounts = await Promise.all(remoteJobsCountPromises);

  // Build XML entries with pagination
  const xmlEntries: string[] = [];

  for (const { slug, jobCount } of remoteJobsCounts) {
    // Calculate total pages using the same logic as the remote-jobs page
    const totalPages = Math.max(
      1,
      Math.ceil(jobCount / DEFAULT_CATEGORY_PAGE_SIZE),
    );

    // Page 1 (canonical, no /page/1)
    xmlEntries.push(`
  <url>
    <loc>${baseUrl}/remote-jobs/${slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`);

    // Pages 2..N (only if there are multiple pages)
    for (let page = 2; page <= totalPages; page++) {
      xmlEntries.push(`
  <url>
    <loc>${baseUrl}/remote-jobs/${slug}/page/${page}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.6</priority>
  </url>`);
    }
  }

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries.join("\n")}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}

