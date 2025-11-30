import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";
import { getCanonical } from "@/lib/seo/canonical";

export const runtime = "nodejs";

const URLS_PER_SITEMAP = 5000; // Chunk size

/**
 * Paginated companies sitemap
 * Route: /sitemap-companies-2.xml, /sitemap-companies-3.xml, etc.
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

  // Query companies with valid slugs and at least one open position
  const { data: companies, error } = await supabase
    .from("companies")
    .select("slug, updated_at, enriched_at, created_at, open_positions_count")
    .not("slug", "is", null)
    .neq("slug", "")
    .neq("slug", "unknown-company") // Exclude internal fallback company
    .gt("open_positions_count", 0)
    .order("updated_at", { ascending: false })
    .range(offset, offset + URLS_PER_SITEMAP - 1);

  if (error) {
    console.error(`[sitemap-companies-${page}] Error fetching companies:`, error);
    const emptyXml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    ].join("\n");
    return new NextResponse(emptyXml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  }

  const urls = (companies ?? [])
    .filter((company) => company.slug !== null && company.slug !== undefined && company.slug !== "")
    .map((company) => {
      // Use canonical URL (no trailing slash)
      const loc = getCanonical(`/companies/${company.slug}`);
      const lastmodSrc = company.enriched_at ?? company.updated_at ?? company.created_at;
      const lastmod = lastmodSrc
        ? new Date(lastmodSrc).toISOString().split("T")[0]
        : undefined;
      return { loc, lastmod };
    });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(({ loc, lastmod }) => {
      const lastmodTag = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
      return `  <url>
    <loc>${loc}</loc>${lastmodTag}
  </url>`;
    }),
    "</urlset>",
  ].join("\n");

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

