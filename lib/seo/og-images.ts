// lib/seo/og-images.ts
import { getSiteUrl } from "@/lib/site";

/**
 * Static OG image yang dipakai di homepage (Remote Jobs Without Borders card).
 * URL absolut untuk dipakai di Twitter / OG.
 *
 * NOTE: Twitter/X sering gagal render dynamic OG image.
 * Image static ini sudah terbukti konsisten muncul di Twitter card preview.
 */
export function getHomepageOgImageUrl(): string {
  const siteUrl = getSiteUrl();
  // Path yang sama persis seperti yang dipakai di homepage metadata
  return `${siteUrl}/og-image.png`;
}
