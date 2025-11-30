import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { allGuides } from "@/data/guides";
import { getAllGuides } from "@/lib/guides/getAllGuides";

export const runtime = "nodejs";

export async function GET() {
  const baseUrl = getSiteUrl();

  // Get all MDX guides
  const mdxGuides = await getAllGuides();

  // Create a set of slugs from JSON guides to avoid duplicates
  const jsonGuideSlugs = new Set(allGuides.map((guide) => guide.slug));

  // Add JSON guide URLs
  const jsonUrls = allGuides.map((guide) => {
    const loc = `${baseUrl}/guides/${guide.slug}`;
    return `  <url>
    <loc>${loc}</loc>
  </url>`;
  });

  // Add MDX-only guide URLs (those not in JSON)
  const mdxOnlyUrls = mdxGuides
    .filter((guide) => !jsonGuideSlugs.has(guide.frontmatter.slug))
    .map((guide) => {
      const loc = `${baseUrl}/guides/${guide.frontmatter.slug}`;
      return `  <url>
    <loc>${loc}</loc>
  </url>`;
    });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...jsonUrls,
    ...mdxOnlyUrls,
    "</urlset>",
  ].join("\n");

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
