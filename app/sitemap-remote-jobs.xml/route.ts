import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { remoteJobsConfig } from "@/lib/remoteJobsConfig";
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

  const slugsToProcess = needsChunking
    ? chunkArray(remoteJobsConfig, MAX_URLS_PER_SITEMAP)[0] // First chunk only for now
    : remoteJobsConfig;

  // Build XML entries (root pages only, no pagination)
  const xmlEntries: string[] = [];

  for (const config of slugsToProcess) {
    // Only include root page (no pagination URLs in sitemap)
    xmlEntries.push(`
  <url>
    <loc>${baseUrl}/remote-jobs/${config.slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`);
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

