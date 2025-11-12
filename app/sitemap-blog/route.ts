import { NextResponse } from "next/server";
import { getAllPublishedArticles } from "@/lib/repos/articlesRepo";

export const runtime = "nodejs";

/**
 * Sitemap for blog articles.
 * Returns JSON array of URLs for published articles.
 * Regenerates automatically when called (no caching).
 */
export async function GET() {
  const { data } = await getAllPublishedArticles();
  const urls =
    data?.map((d) => ({
      url: `https://www.workanywhere.pro/blog/${d.slug}`,
      lastModified: d.published_at,
    })) || [];
  return NextResponse.json(urls, {
    headers: {
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

