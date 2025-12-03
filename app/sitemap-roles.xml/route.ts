// app/sitemap-roles.xml/route.ts

import { getAllRoleUrls, paginateRoles, generateSitemapIndexXml } from "@/lib/programmatic/sitemap/role-sitemap";

export async function GET() {
  // Ambil semua role urls
  const all = getAllRoleUrls();

  // Paginate (max 500 per page)
  const pages = paginateRoles(all);

  const totalPages = pages.length;

  // Generate sitemap index XML
  const xml = generateSitemapIndexXml(totalPages);

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600"
    }
  });
}
