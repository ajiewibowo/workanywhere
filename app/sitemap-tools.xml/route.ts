import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";

/**
 * Sitemap for /tools pages
 *
 * Contains all static tool pages (6 total):
 * - /tools (index)
 * - /tools/job-title-normalizer
 * - /tools/resume-keyword-extractor
 * - /tools/remote-savings-calculator
 * - /tools/time-zone-overlap
 * - /tools/remote-after-tax-income-calculator
 */
export async function GET() {
  const baseUrl = getSiteUrl();

  const toolUrls = [
    `${baseUrl}/tools`,
    `${baseUrl}/tools/job-title-normalizer`,
    `${baseUrl}/tools/resume-keyword-extractor`,
    `${baseUrl}/tools/remote-savings-calculator`,
    `${baseUrl}/tools/time-zone-overlap`,
    `${baseUrl}/tools/remote-after-tax-income-calculator`,
    `${baseUrl}/tools/remote-job-offer-comparison`,
    `${baseUrl}/tools/remote-hourly-to-salary-calculator`,
    `${baseUrl}/tools/remote-salary-to-hourly-calculator`,
    `${baseUrl}/tools/1099-generator`,
  ];

  const urls = toolUrls.map((url) => {
    return `  <url>
    <loc>${url}</loc>
  </url>`;
  });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    "</urlset>",
  ].join("\n");

  return new NextResponse(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
