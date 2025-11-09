import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { remoteJobsConfig } from "@/lib/remoteJobsConfig";

export const runtime = "nodejs";

export async function GET() {
  const baseUrl = getSiteUrl();
  const lastmod = new Date().toISOString().split("T")[0];

  const urls = remoteJobsConfig.map((item) => {
    const loc = `${baseUrl}/remote-jobs/${item.slug}`;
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
    headers: { "Content-Type": "application/xml" },
  });
}

