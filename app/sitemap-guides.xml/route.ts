import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { allGuides } from "@/data/guides";

export const runtime = "nodejs";

export async function GET() {
  const baseUrl = getSiteUrl();

  const urls = allGuides.map((guide) => {
    const loc = `${baseUrl}/guides/${guide.slug}`;
    return `  <url>
    <loc>${loc}</loc>
  </url>`;
  });

  // Add standalone MDX guide pages
  const standaloneGuides = [
    "remote-work-knowledge-graph",
  ];

  const standaloneUrls = standaloneGuides.map((slug) => {
    const loc = `${baseUrl}/guides/${slug}`;
    return `  <url>
    <loc>${loc}</loc>
  </url>`;
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    ...standaloneUrls,
    "</urlset>",
  ].join("\n");

  return new NextResponse(xml, {
    headers: { "Content-Type": "application/xml" },
  });
}
