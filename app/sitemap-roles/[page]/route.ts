// app/sitemap-roles/[page]/route.ts

import {
  getAllRoleUrls,
  paginateRoles,
  generateSitemapXml,
} from "@/lib/programmatic/sitemap/role-sitemap";

// Next.js akan mem-pass params sebagai Promise di versi baru
interface RouteContext {
  params: Promise<{
    page: string;
  }>;
}

export async function GET(_request: Request, context: RouteContext) {
  // 🔥 Unwrap params (karena sekarang Promise)
  const { page } = await context.params; // contoh: "1" atau "1.xml"

  const cleaned = page.replace(/\.xml$/i, ""); // buang ".xml" kalau ada
  const pageNumber = Number(cleaned);

  if (isNaN(pageNumber) || pageNumber < 1) {
    return new Response("Not Found", { status: 404 });
  }

  const all = getAllRoleUrls();
  const pages = paginateRoles(all);
  const totalPages = pages.length || 1;

  if (pageNumber > totalPages) {
    return new Response("Not Found", { status: 404 });
  }

  const items = pages[pageNumber - 1] ?? [];

  const xml = generateSitemapXml(items);

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
