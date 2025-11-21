// app/sitemap-categories.xml/route.ts
import { NextResponse } from "next/server";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server"; // 🔁 ganti ini
import { DEFAULT_CATEGORY_PAGE_SIZE } from "@/lib/pagination";
import {
  chunkArray,
  MAX_URLS_PER_SITEMAP,
  getChunkingInfo,
} from "@/lib/sitemap-chunking";

export const runtime = "nodejs";

// Enterprise chunking support - prepares for future scalability
const { needsChunking } = getChunkingInfo(
  JOB_CATEGORIES.length,
  MAX_URLS_PER_SITEMAP,
);

export async function GET() {
  const baseUrl = getSiteUrl();
  const lastmod = new Date().toISOString();

  // Supabase server client (no auth, purely public data)
  const supabase = createServerClient();

  const categoriesToProcess = needsChunking
    ? chunkArray(JOB_CATEGORIES, MAX_URLS_PER_SITEMAP)[0] // First chunk only for now
    : JOB_CATEGORIES;

  // Fetch job counts for all categories in parallel for better performance
  const categoryCountPromises = categoriesToProcess.map(async (slug) => {
    // Use the EXACT same filter as the category jobs page:
    // - .from("jobs") (not jobs_with_categories)
    // - .contains("categories", [slug]) (array filter, not category_slug)
    // - Same duplicate filter logic
    const { count, error } = await supabase
      .from("jobs")
      .select("*", { count: "exact", head: true })
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .contains("categories", [slug]);

    // Fallback to 0 if error occurs
    const jobCount = !error && typeof count === "number" ? count : 0;

    return { slug, jobCount };
  });

  // Wait for all counts to complete in parallel
  const categoryCounts = await Promise.all(categoryCountPromises);

  // Build XML entries with pagination
  const xmlEntries: string[] = [];

  for (const { slug, jobCount } of categoryCounts) {
    // Calculate total pages using the same logic as the category page
    const totalPages = Math.max(
      1,
      Math.ceil(jobCount / DEFAULT_CATEGORY_PAGE_SIZE),
    );

    // Page 1 (canonical, no /page/1)
    xmlEntries.push(`
  <url>
    <loc>${baseUrl}/jobs/category/${slug}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>`);

    // Pages 2..N (only if there are multiple pages)
    for (let page = 2; page <= totalPages; page++) {
      xmlEntries.push(`
  <url>
    <loc>${baseUrl}/jobs/category/${slug}/page/${page}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.6</priority>
  </url>`);
    }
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
