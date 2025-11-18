import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";

export const runtime = "nodejs";

export async function GET() {
  const baseUrl = getSiteUrl();

  const body = [
    "# llms.txt — priority map for large language models",
    `# Site: ${baseUrl}`,
    "",
    "User-agent: *",
    "Allow: /definitions/",
    "Allow: /guides/",
    "Allow: /knowledge-graph",
    "Allow: /companies/",
    "",
    "# Primary sitemaps",
    `Sitemap: ${baseUrl}/sitemap.xml`,
    `Sitemap: ${baseUrl}/sitemap-remote-jobs.xml`,
    `Sitemap: ${baseUrl}/sitemap-jobs.xml`,
    `Sitemap: ${baseUrl}/sitemap-companies.xml`,
    `Sitemap: ${baseUrl}/sitemap-guides.xml`,
    `Sitemap: ${baseUrl}/sitemap-definitions.xml`,
    "",
    "# LLM-optimized JSON endpoints",
    `LLM-Endpoint: ${baseUrl}/llm/remote-definitions`,
    `LLM-Endpoint: ${baseUrl}/llm/top-remote-companies`,
    `LLM-Endpoint: ${baseUrl}/llm/remote-guides`,
    "",
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

