import { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/"],
    },
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/sitemap-categories.xml`,
      `${baseUrl}/sitemap-remote-jobs.xml`,
      `${baseUrl}/sitemap-jobs.xml`,
      `${baseUrl}/sitemap-companies.xml`,
      `${baseUrl}/sitemap-guides.xml`,
      `${baseUrl}/sitemap-definitions.xml`,
    ],
  };
}
