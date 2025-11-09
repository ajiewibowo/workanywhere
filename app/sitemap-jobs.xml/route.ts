import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const baseUrl = getSiteUrl();
  const supabase = createServerClient();

  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("slug, updated_at, created_at")
    .not("slug", "is", null)
    .order("updated_at", { ascending: false })
    .limit(5000);

  if (error) {
    // Fallback minimal XML kosong
    const emptyXml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    ].join("\n");
    return new NextResponse(emptyXml, {
      headers: { "Content-Type": "application/xml" },
    });
  }

  const urls = (jobs ?? [])
    .filter((job) => job.slug !== null && job.slug !== undefined)
    .map((job) => {
      const loc = `${baseUrl}/jobs/${job.slug}`;
      const lastmodSrc = job.updated_at ?? job.created_at;
      const lastmod = lastmodSrc
        ? new Date(lastmodSrc).toISOString().split("T")[0]
        : new Date().toISOString().split("T")[0];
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

