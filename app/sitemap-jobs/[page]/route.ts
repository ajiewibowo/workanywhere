import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";
import { getCanonical } from "@/lib/seo/canonical";

export const runtime = "nodejs";

const URLS_PER_SITEMAP = 5000; // Chunk size

/**
 * Paginated jobs sitemap
 * Route: /sitemap-jobs-2.xml, /sitemap-jobs-3.xml, etc.
 */
export async function GET(
  req: Request,
  { params }: { params: Promise<{ page: string }> }
) {
  const { page: pageStr } = await params;
  const baseUrl = getSiteUrl();
  const supabase = createServerClient();
  const page = parseInt(pageStr || "1", 10);
  const offset = (page - 1) * URLS_PER_SITEMAP;

  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("slug, posted_at, created_at")
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
    .order("posted_at", { ascending: false, nullsFirst: false })
    .range(offset, offset + URLS_PER_SITEMAP - 1);

  if (error) {
    console.error(`[sitemap-jobs-${page}] Error fetching jobs:`, error);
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

