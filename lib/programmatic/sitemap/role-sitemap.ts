// lib/programmatic/sitemap/role-sitemap.ts

import { getAllRoles } from "../role-factory/RoleFactory";

const BASE_URL = "https://www.workanywhere.pro";
const PAGE_SIZE = 500;

function iso(date: Date = new Date()) {
  return date.toISOString();
}

export function getAllRoleUrls() {
  const roles = getAllRoles();

  const filtered = roles.filter((role) => {
    if (role.flags?.hidden) return false;
    if (role.flags?.experimental) return false;
    return true;
  });

  return filtered.map((role) => {
    const slug = role.slug;
    const loc = `${BASE_URL}/remote-jobs/${slug}`;

    return {
      slug,
      loc,
      lastmod: iso(),
      priority: 0.8,
    };
  });
}

export function paginateRoles<T>(roles: T[], size: number = PAGE_SIZE) {
  const pages: T[][] = [];
  for (let i = 0; i < roles.length; i += size) {
    pages.push(roles.slice(i, i + size));
  }
  return pages;
}

export function generateSitemapXml(items: ReturnType<typeof getAllRoleUrls>) {
  const urls = items
    .map((item) => {
      return `
  <url>
    <loc>${item.loc}</loc>
    <lastmod>${item.lastmod}</lastmod>
    <priority>${item.priority}</priority>
  </url>`;
    })
    .join("");

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`;
}

export function generateSitemapIndexXml(totalPages: number) {
  let xmlEntries = "";

  for (let i = 1; i <= totalPages; i++) {
    // 🔥 Per sitemap page → pakai .xml di URL
    xmlEntries += `
  <sitemap>
    <loc>${BASE_URL}/sitemap-roles/${i}.xml</loc>
    <lastmod>${iso()}</lastmod>
  </sitemap>`;
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex
  xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</sitemapindex>`;
}
