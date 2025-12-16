import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";
import { getJobs } from "@/lib/jobs";
import { getCompanies } from "@/app/companies/_components/companies-root-page";
import { PAGE_SIZE as COMPANIES_PAGE_SIZE } from "@/lib/companies/getRemoteCompanies";

export const runtime = "nodejs";

const URLS_PER_SITEMAP = 5000; // Chunk size for jobs and companies

/**
 * Sitemap Index - Links all segmented sitemaps
 *
 * NOTE: sitemap.xml is intentionally disabled. sitemap-index.xml is the canonical entry point.
 *
 * Structure:
 * - /sitemap-index.xml (this file - canonical entry point)
 * - /sitemap-jobs-[page].xml (chunked, 5000 URLs per page)
 * - /sitemap-companies-[page].xml (chunked, 5000 URLs per page)
 * - /sitemap-remote-jobs.xml (skill pages)
 * - /sitemap-roles.xml (canonical role pages, ~50-60 URLs)
 * - /sitemap-guides.xml
 * - /sitemap-definitions.xml
 */
export async function GET() {
  const baseUrl = getSiteUrl();
  const now = new Date().toISOString();

  // Calculate number of job sitemap pages needed
  let jobSitemapCount = 1;
  try {
    const { count } = await getJobs({ page: 1 });
    jobSitemapCount = Math.ceil(count / URLS_PER_SITEMAP) || 1;
  } catch (error) {
    console.error("[sitemap-index] Error fetching jobs count:", error);
  }

  // Calculate number of company sitemap pages needed
  let companySitemapCount = 1;
  try {
    const { count } = await getCompanies(1);
    companySitemapCount = Math.ceil(count / URLS_PER_SITEMAP) || 1;
  } catch (error) {
    console.error("[sitemap-index] Error fetching companies count:", error);
  }

  // Build sitemap index XML
  const sitemaps: string[] = [];

  // Add job sitemaps
  for (let i = 1; i <= jobSitemapCount; i++) {
    const filename = i === 1 ? "sitemap-jobs.xml" : `sitemap-jobs/${i}`;
    sitemaps.push(
      `  <sitemap>
    <loc>${baseUrl}/${filename}</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
    );
  }

  // Add company sitemaps
  for (let i = 1; i <= companySitemapCount; i++) {
    const filename = i === 1 ? "sitemap-companies.xml" : `sitemap-companies/${i}`;
    sitemaps.push(
      `  <sitemap>
    <loc>${baseUrl}/${filename}</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
    );
  }

  // Add remote jobs (skills/roles) sitemap
  sitemaps.push(
    `  <sitemap>
    <loc>${baseUrl}/sitemap-remote-jobs.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
  );

  // Add roles sitemap
  sitemaps.push(
    `  <sitemap>
    <loc>${baseUrl}/sitemap-roles.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
  );

  // Add guides sitemap
  sitemaps.push(
    `  <sitemap>
    <loc>${baseUrl}/sitemap-guides.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
  );

  // Add definitions sitemap
  sitemaps.push(
    `  <sitemap>
    <loc>${baseUrl}/sitemap-definitions.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
  );

  // Add tools sitemap
  sitemaps.push(
    `  <sitemap>
    <loc>${baseUrl}/sitemap-tools.xml</loc>
    <lastmod>${now}</lastmod>
  </sitemap>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemaps.join("\n")}
</sitemapindex>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}

