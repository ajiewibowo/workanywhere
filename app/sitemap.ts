import { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";
import { createServerClient } from "@/lib/supabase/server";
import { remoteJobsConfig } from "@/lib/remoteJobsConfig";
import { allGuides } from "@/data/guides";
import { getAllGuides } from "@/lib/guides/getAllGuides";
import { getJobs, PAGE_SIZE } from "@/lib/jobs";
import { getCompanies, PAGE_SIZE as COMPANIES_PAGE_SIZE } from "@/app/companies/_components/companies-root-page";
import { JOB_CATEGORIES } from "@/data/jobCategories";
import { getChunkingInfo, MAX_URLS_PER_SITEMAP, getChunkFilename } from "@/lib/sitemap-chunking";

export const runtime = "nodejs";

function calculateJobPriority(postedAt: string | null, createdAt: string | null): number {
  const now = new Date();
  const postedDate = postedAt ? new Date(postedAt) : createdAt ? new Date(createdAt) : null;
  
  if (!postedDate) return 0.6;
  
  const daysSincePosted = Math.floor((now.getTime() - postedDate.getTime()) / (1000 * 60 * 60 * 24));
  
  if (daysSincePosted <= 3) return 1.0;
  if (daysSincePosted <= 7) return 0.9;
  if (daysSincePosted <= 30) return 0.8;
  return 0.6;
}

function calculateCompanyPriority(openPositionsCount: number | null): number {
  const count = openPositionsCount ?? 0;
  if (count >= 10) return 0.9;
  if (count >= 3) return 0.8;
  return 0.6;
}

function calculateCategoryPriority(jobCount: number): number {
  if (jobCount >= 50) return 0.9;
  if (jobCount >= 10) return 0.8;
  return 0.6;
}

async function getCategoryJobCount(
  supabase: ReturnType<typeof createServerClient>,
  config: typeof remoteJobsConfig[0]
): Promise<{ count: number; newestJobDate: Date | null }> {
  const titleFilters = config.keywords.map(
    (keyword) => `title.ilike.%${keyword}%`
  );
  const skillsFilters = config.keywords.map(
    (keyword) => `skills.cs.{${keyword}}`
  );
  const allFilters = [...titleFilters, ...skillsFilters];

  let query = supabase
    .from("jobs")
    .select("posted_at, created_at", { count: "exact" })
    .not("slug", "is", null)
    .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

  if (allFilters.length > 0) {
    query = query.or(allFilters.join(","));
  }

  query = query.order("posted_at", { ascending: false, nullsFirst: false }).limit(1);

  const { data, count, error } = await query;

  if (error || !data) {
    return { count: 0, newestJobDate: null };
  }

  const newestJobDate = data[0]?.posted_at 
    ? new Date(data[0].posted_at) 
    : data[0]?.created_at 
    ? new Date(data[0].created_at) 
    : null;

  return { count: count ?? 0, newestJobDate };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();
  const supabase = createServerClient();

  const routes: MetadataRoute.Sitemap = [];

  // Homepage - priority 1.0, daily
  routes.push({
    url: `${baseUrl}/`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 1.0,
  });

  // Add pagination pages for homepage
  try {
    const { count } = await getJobs({ page: 1 });
    const totalPages = Math.ceil(count / PAGE_SIZE);
    
    // Add pages from 2 to totalPages (page 1 is already added as homepage)
    for (let p = 2; p <= totalPages; p++) {
      routes.push({
        url: `${baseUrl}/page/${p}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch (error) {
    console.error("[sitemap] Error fetching jobs count for pagination:", error);
  }

  // Add pagination pages for companies
  try {
    const { count } = await getCompanies(1);
    const totalCompaniesPages = Math.ceil(count / COMPANIES_PAGE_SIZE);
    
    // Add pages from 2 to totalCompaniesPages (page 1 is already added as /companies)
    for (let p = 2; p <= totalCompaniesPages; p++) {
      routes.push({
        url: `${baseUrl}/companies/page/${p}`,
        lastModified: now,
        changeFrequency: "daily",
        priority: 0.7,
      });
    }
  } catch (error) {
    console.error("[sitemap] Error fetching companies count for pagination:", error);
  }

  // Static routes
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: `${baseUrl}/jobs`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/companies`,
      lastModified: now,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/remote-jobs`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/rss`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/newsletter`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/tools/remote-savings-calculator`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/tools/time-zone-overlap-calculator`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/disclaimer`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/about`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/guides`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/definitions`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${baseUrl}/knowledge-graph`,
      lastModified: now,
      changeFrequency: "weekly",
      priority: 0.7,
    },
  ];
  routes.push(...staticRoutes);

  // Add guide pages from JSON
  const guideRoutes: MetadataRoute.Sitemap = allGuides.map((guide) => ({
    url: `${baseUrl}/guides/${guide.slug}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.7,
  }));
  routes.push(...guideRoutes);

  // Add MDX-only guides (those not in JSON)
  try {
    const mdxGuides = await getAllGuides();
    const jsonGuideSlugs = new Set(allGuides.map((guide) => guide.slug));
    const mdxOnlyRoutes: MetadataRoute.Sitemap = mdxGuides
      .filter((guide) => !jsonGuideSlugs.has(guide.frontmatter.slug))
      .map((guide) => ({
        url: `${baseUrl}/guides/${guide.frontmatter.slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      }));
    routes.push(...mdxOnlyRoutes);
  } catch (error) {
    console.error("[sitemap] Error fetching MDX guides:", error);
  }

  // Fetch jobs for dynamic job pages
  try {
    const { data: jobs, error: jobsError } = await supabase
      .from("jobs")
      .select("slug, posted_at, created_at")
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .limit(10000); // Reasonable limit for sitemap

    if (!jobsError && jobs) {
      const jobRoutes: MetadataRoute.Sitemap = jobs.map((job) => {
        const priority = calculateJobPriority(job.posted_at, job.created_at);
        const lastModified = job.posted_at 
          ? new Date(job.posted_at) 
          : job.created_at 
          ? new Date(job.created_at) 
          : now;

        return {
          url: `${baseUrl}/jobs/${job.slug}`,
          lastModified,
          changeFrequency: "daily" as const,
          priority,
        };
      });
      routes.push(...jobRoutes);
    }
  } catch (error) {
    console.error("[sitemap] Error fetching jobs:", error);
  }

  // Fetch companies for dynamic company pages
  try {
    const { data: companies, error: companiesError } = await supabase
      .from("companies")
      .select("slug, updated_at, enriched_at, created_at, open_positions_count")
      .not("slug", "is", null)
      .neq("slug", "")
      .limit(5000);

    if (!companiesError && companies) {
      const companyRoutes: MetadataRoute.Sitemap = companies.map((company) => {
        const priority = calculateCompanyPriority(company.open_positions_count);
        const lastModified = company.enriched_at
          ? new Date(company.enriched_at)
          : company.updated_at
          ? new Date(company.updated_at)
          : company.created_at
          ? new Date(company.created_at)
          : now;

        return {
          url: `${baseUrl}/companies/${company.slug}`,
          lastModified,
          changeFrequency: "daily" as const,
          priority,
        };
      });
      routes.push(...companyRoutes);
    }
  } catch (error) {
    console.error("[sitemap] Error fetching companies:", error);
  }

  // Fetch category pages with dynamic priorities
  try {
    const categoryPromises = remoteJobsConfig.map(async (config) => {
      const { count, newestJobDate } = await getCategoryJobCount(supabase, config);
      const priority = calculateCategoryPriority(count);
      const lastModified = newestJobDate ?? now;

      return {
        url: `${baseUrl}/remote-jobs/${config.slug}`,
        lastModified,
        changeFrequency: "weekly" as const,
        priority,
      };
    });

    const categoryRoutes = await Promise.all(categoryPromises);
    routes.push(...categoryRoutes);
  } catch (error) {
    console.error("[sitemap] Error fetching categories:", error);
  }

  // Add job category pages (/jobs/category/[slug])
  try {
    const jobCategoryRoutes: MetadataRoute.Sitemap = JOB_CATEGORIES.map((slug) => ({
      url: `${baseUrl}/jobs/category/${slug}`,
      lastModified: now,
      changeFrequency: "hourly" as const,
      priority: 0.8,
    }));
    routes.push(...jobCategoryRoutes);
  } catch (error) {
    console.error("[sitemap] Error adding job category routes:", error);
  }

  // Add category sitemap entry (sitemap index reference)
  // Automatically includes chunked sitemaps if categories exceed 10k
  try {
    const { needsChunking, chunkCount } = getChunkingInfo(
      JOB_CATEGORIES.length,
      MAX_URLS_PER_SITEMAP
    );

    if (needsChunking) {
      // Add all chunked sitemaps
      for (let i = 1; i <= chunkCount; i++) {
        const chunkFilename = getChunkFilename("sitemap-categories", i);
        routes.push({
          url: `${baseUrl}/${chunkFilename}`,
          lastModified: now,
          changeFrequency: "daily" as const,
          priority: 0.7,
        });
      }
    } else {
      // Single sitemap (current state)
      routes.push({
        url: `${baseUrl}/sitemap-categories.xml`,
        lastModified: now,
        changeFrequency: "daily" as const,
        priority: 0.7,
      });
    }
  } catch (error) {
    console.error("[sitemap] Error adding category sitemap entries:", error);
    // Fallback to single sitemap
    routes.push({
      url: `${baseUrl}/sitemap-categories.xml`,
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.7,
    });
  }

  return routes;
}


