import { NextResponse } from "next/server";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET() {
  const baseUrl = getSiteUrl();
  const supabase = createServerClient();

  // Query companies with valid slugs and at least one open position
  // Note: open_positions_count defaults to 0 in the database schema
  // If open_positions_count becomes unreliable in the future, remove the .gt() filter
  // and include all companies with valid slugs instead
  const { data: companies, error } = await supabase
    .from("companies")
    .select("slug, updated_at, open_positions_count")
    .not("slug", "is", null)
    .neq("slug", "")
    .neq("slug", "unknown-company") // Exclude internal fallback company
    .gt("open_positions_count", 0)
    .order("updated_at", { ascending: false })
    .limit(5000);

  if (error) {
    console.error("[sitemap-companies] Error fetching companies:", error);
    // Fallback minimal XML
    const emptyXml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
    ].join("\n");
    return new NextResponse(emptyXml, {
      status: 200,
      headers: {
        "Content-Type": "application/xml; charset=utf-8",
      },
    });
  }

  const urls = (companies ?? [])
    .filter((company) => company.slug !== null && company.slug !== undefined && company.slug !== "")
    .map((company) => {
      const loc = `${baseUrl}/companies/${company.slug}`;
      const lastmod = company.updated_at
        ? new Date(company.updated_at).toISOString().split("T")[0]
        : undefined;
      return { loc, lastmod };
    });

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(({ loc, lastmod }) => {
      const lastmodTag = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : "";
      return `  <url>
    <loc>${loc}</loc>${lastmodTag}
  </url>`;
    }),
    "</urlset>",
  ].join("\n");

  return new NextResponse(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}

