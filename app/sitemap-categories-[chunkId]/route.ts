// app/sitemap-categories-[chunkId]/route.ts
// Dynamic route handler for chunked category sitemaps (future scalability)
// Handles routes like /sitemap-categories-2.xml, /sitemap-categories-3.xml, etc.
import { NextResponse } from "next/server";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { getSiteUrl } from "@/lib/site";
import { chunkArray, MAX_URLS_PER_SITEMAP, getChunkingInfo } from "@/lib/sitemap-chunking";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  context: { params: Promise<{ chunkId: string }> }
) {
  const baseUrl = getSiteUrl();
  const lastmod = new Date().toISOString();
  const { chunkId } = await context.params;

  // Parse chunk ID (should be a number like "2", "3", etc.)
  const chunkIndex = parseInt(chunkId, 10);
  
  if (isNaN(chunkIndex) || chunkIndex < 2) {
    // Invalid chunk ID - return 404 or empty sitemap
    const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;
    return new NextResponse(emptyXml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
      },
    });
  }

  const { needsChunking, chunkCount } = getChunkingInfo(
    JOB_CATEGORIES.length,
    MAX_URLS_PER_SITEMAP
  );

  // If chunking is not needed or chunk index exceeds available chunks, return empty
  if (!needsChunking || chunkIndex > chunkCount) {
    const emptyXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
</urlset>`;
    return new NextResponse(emptyXml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
      },
    });
  }

  // Get the specific chunk (chunkIndex is 1-based, array is 0-based)
  const chunks = chunkArray(JOB_CATEGORIES, MAX_URLS_PER_SITEMAP);
  const categoriesToProcess = chunks[chunkIndex - 1] || [];

  const urls = categoriesToProcess.map(
    (slug) => `  <url>
    <loc>${baseUrl}/jobs/category/${slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`
  ).join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}

