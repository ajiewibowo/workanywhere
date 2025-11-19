// app/sitemap-categories.xml/route.ts
import { NextResponse } from "next/server";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { getSiteUrl } from "@/lib/site";
import { chunkArray, MAX_URLS_PER_SITEMAP, getChunkingInfo } from "@/lib/sitemap-chunking";

export const runtime = "nodejs";

// Enterprise chunking support - prepares for future scalability
// When JOB_CATEGORIES exceeds 10,000, this will serve chunk 1
// Other chunks will be served by app/sitemap-categories-[chunkId]/route.ts
const { needsChunking } = getChunkingInfo(JOB_CATEGORIES.length, MAX_URLS_PER_SITEMAP);

export async function GET() {
  const baseUrl = getSiteUrl();
  const lastmod = new Date().toISOString();

  // For now, generate single sitemap (JOB_CATEGORIES < 10k)
  // When categories exceed 10k, this will serve chunk 1, others via dynamic routes
  const categoriesToProcess = needsChunking
    ? chunkArray(JOB_CATEGORIES, MAX_URLS_PER_SITEMAP)[0] // First chunk
    : JOB_CATEGORIES;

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

