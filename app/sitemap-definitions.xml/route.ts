import { getAllDefinitions } from "@/data/definitions";

const baseUrl = "https://www.workanywhere.pro";

export async function GET() {
  const definitions = getAllDefinitions();
  const lastmod = new Date().toISOString();

  const urls = definitions
    .map((def) => {
      return `<url>
  <loc>${baseUrl}/definitions/${def.slug}</loc>
  <lastmod>${lastmod}</lastmod>
  <changefreq>weekly</changefreq>
  <priority>0.7</priority>
</url>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
