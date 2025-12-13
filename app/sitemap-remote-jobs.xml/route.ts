import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { remoteJobsConfig } from "@/lib/remoteJobsConfig";
import {
  chunkArray,
  MAX_URLS_PER_SITEMAP,
  getChunkingInfo,
} from "@/lib/sitemap-chunking";
import { readFileSync } from "fs";
import { join } from "path";

export const runtime = "nodejs";

function getFilteredRemoteJobsConfig() {
  try {
    const auditPath = join(process.cwd(), "data", "skill-discovery-status.json");
    const auditData = JSON.parse(readFileSync(auditPath, "utf-8"));
    const allowedSlugs = new Set(auditData.ok_with_jobs || []);
    
    // Only include slugs that are in ok_with_jobs
    return remoteJobsConfig.filter((config) => allowedSlugs.has(config.slug));
  } catch (error) {
    // Fail safe: if audit file is missing, include nothing
    console.warn("[sitemap-remote-jobs] Audit file not found, excluding all skill pages");
    return [];
  }
}

// Enterprise chunking support - prepares for future scalability
const filteredConfig = getFilteredRemoteJobsConfig();
const { needsChunking } = getChunkingInfo(
  filteredConfig.length,
  MAX_URLS_PER_SITEMAP,
);

export async function GET() {
  const baseUrl = getSiteUrl();
  const lastmod = new Date().toISOString();

  const slugsToProcess = needsChunking
    ? chunkArray(filteredConfig, MAX_URLS_PER_SITEMAP)[0] // First chunk only for now
    : filteredConfig;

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

