// lib/programmatic/seo/role-breadcrumb-jsonld.ts

/**
 * Input minimal untuk membangun JSON-LD BreadcrumbList
 * untuk role pages WA.pro.
 */
export interface RoleBreadcrumbJsonLdInput {
  slug: string;
  title: string;
}

/**
 * Base URL canonical WA.pro.
 * NOTE: konsisten dengan helper lain (role-jsonld.ts).
 */
const BASE_URL = "https://www.workanywhere.pro";

/**
 * Utility kecil untuk build ListItem schema.
 */
function buildListItem(position: number, name: string, itemUrl: string) {
  return {
    "@type": "ListItem",
    position,
    name,
    item: itemUrl,
  };
}

/**
 * Membangun object JSON-LD BreadcrumbList untuk halaman role.
 *
 * Struktur:
 * Home → Remote Jobs → {Role Title}
 */
export function buildRoleBreadcrumbJsonLd(
  input: RoleBreadcrumbJsonLdInput
): Record<string, unknown> {
  const slug = input.slug.trim();
  const title = input.title.trim();

  const safeTitle = title.length > 0 ? title : "Remote Role";
  const safeSlug = slug.length > 0 ? slug : "remote-role";

  const homeUrl = `${BASE_URL}/`;
  const remoteJobsUrl = `${BASE_URL}/remote-jobs`;
  const roleUrl = `${BASE_URL}/remote-jobs/${safeSlug}`;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      buildListItem(1, "Home", homeUrl),
      buildListItem(2, "Remote Jobs", remoteJobsUrl),
      buildListItem(3, safeTitle, roleUrl),
    ],
  };

  return schema;
}

/**
 * Helper untuk mengubah BreadcrumbList object menjadi string JSON
 * yang siap di-inject ke:
 *
 * <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd }} />
 */
export function stringifyRoleBreadcrumbJsonLd(
  input: RoleBreadcrumbJsonLdInput
): string {
  const schema = buildRoleBreadcrumbJsonLd(input);
  return JSON.stringify(schema);
}
