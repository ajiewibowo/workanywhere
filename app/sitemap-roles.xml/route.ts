// app/sitemap-roles.xml/route.ts

import { NextResponse } from "next/server";
import { CANONICAL_ROLES } from "@/lib/programmatic/data/canonical-roles/roles";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";

/**
 * Sitemap for all canonical role pages
 * Returns a flat urlset (NOT paginated)
 * Contains ~50-60 role URLs at /remote-jobs/{slug}
 */
export async function GET() {
  const baseUrl = getSiteUrl();
  const now = new Date().toISOString();

  const urls = CANONICAL_ROLES.map(role => `  <url>
    <loc>${baseUrl}/remote-jobs/${role.slug}</loc>
    <lastmod>${now}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>
  </url>`).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
