import { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: [
          "/",
          "/jobs/*",
          "/companies/*",
          "/guides/*",
          "/definitions/*",
        ],
        disallow: [
          "/admin/*",
          "/api/*",
          "/testing/*",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap-index.xml`,
  };
}
