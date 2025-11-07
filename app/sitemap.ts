import { MetadataRoute } from "next";
import { createServerClient } from "@/lib/supabase/server";
import { SKILL_PAGES } from "@/lib/config/skill-pages";

const FALLBACK_URL = "https://www.workanywhere.pro";

function normalizeBaseUrl(url: string): string {
  // Force using www
  try {
    const u = new URL(url);
    if (!u.hostname.startsWith("www.")) {
      u.hostname = "www." + u.hostname;
    }
    return u.origin;
  } catch {
    return FALLBACK_URL;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createServerClient();
  const envUrl = process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_URL;
  const baseUrl = normalizeBaseUrl(envUrl);

  const [jobsRes, companiesRes] = await Promise.all([
    supabase.from("jobs").select("slug, updated_at"),
    supabase.from("companies").select("slug, updated_at"),
  ]);

  const jobs = jobsRes.data ?? [];
  const companies = companiesRes.data ?? [];
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/jobs`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/newsletter`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/remote-savings-calculator`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/tools/time-zone-overlap-calculator`,
      lastModified: now,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    },
  ];

  const skillRoutes: MetadataRoute.Sitemap = SKILL_PAGES.map((page) => ({
    url: `${baseUrl}/remote-jobs/${page.slug}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: page.kind === "category" ? 0.9 : 0.7,
  }));

  const jobRoutes: MetadataRoute.Sitemap = jobs
    .filter((job) => job.slug)
    .map((job) => ({
      url: `${baseUrl}/jobs/${job.slug}`,
      lastModified: job.updated_at ? new Date(job.updated_at) : now,
      changeFrequency: "daily" as const,
      priority: 0.9,
    }));

  const companyRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/companies`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    },
    ...companies
      .filter((company) => company.slug)
      .map((company) => ({
        url: `${baseUrl}/companies/${company.slug}`,
        lastModified: company.updated_at ? new Date(company.updated_at) : now,
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
  ];

  return [...staticRoutes, ...skillRoutes, ...jobRoutes, ...companyRoutes];
}

