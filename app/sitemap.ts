import { MetadataRoute } from "next";
import { createServerClient } from "@/lib/supabase/server";
import { SKILL_PAGES } from "@/lib/config/skill-pages";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabase = createServerClient();
  const baseUrl = "https://workanywhere.pro";

  const [jobsRes, companiesRes] = await Promise.all([
    supabase.from("jobs").select("slug, updated_at"),
    supabase.from("companies").select("slug, updated_at"),
  ]);

  const jobs = jobsRes.data ?? [];
  const companies = companiesRes.data ?? [];
  const now = new Date();

  const entries: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/companies`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
  ];

  // Add remote-jobs pages
  for (const page of SKILL_PAGES) {
    entries.push({
      url: `${baseUrl}/remote-jobs/${page.slug}`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.7,
    });
  }

  for (const job of jobs) {
    if (job.slug) {
      entries.push({
        url: `${baseUrl}/jobs/${job.slug}`,
        lastModified: job.updated_at ? new Date(job.updated_at) : now,
        changeFrequency: "daily",
        priority: 0.9,
      });
    }
  }

  for (const company of companies) {
    if (company.slug) {
      entries.push({
        url: `${baseUrl}/companies/${company.slug}`,
        lastModified: company.updated_at ? new Date(company.updated_at) : now,
        changeFrequency: "weekly",
        priority: 0.7,
      });
    }
  }

  return entries;
}

