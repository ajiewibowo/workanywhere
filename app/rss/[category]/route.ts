import { NextRequest } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import {
  type RssJob,
  getSiteUrl,
  buildRssChannel,
  buildEmptyRssChannel,
  buildRssItems,
} from "@/lib/rss/build-rss";
import {
  getCategoryFilter,
  applyCategoryFilter,
} from "@/lib/rss/category-filters";

export const runtime = "nodejs";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ category: string }> }
) {
  const startTime = Date.now();
  const buildDate = new Date();
  const siteUrl = getSiteUrl();
  const { category } = await context.params;

  // Get category config or return empty feed for unknown categories
  const categoryConfig = getCategoryFilter(category);
  if (!categoryConfig) {
    // Return empty RSS feed for unknown categories (safer for RSS readers than 404)
    const rssXml = buildEmptyRssChannel({
      title: `WorkAnywhere.pro — ${category} Remote Jobs`,
      siteUrl,
      description: `Curated remote jobs aggregated, deduplicated, and AI-enriched by WorkAnywhere.pro.`,
      buildDate,
    });
    return new Response(rssXml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=600",
      },
    });
  }

  const { readableName } = categoryConfig;

  try {
    const supabase = createServerClient();

    // Build base query with standard filters
    let query = supabase
      .from("jobs")
      .select("slug, title, company, location, posted_at, job_summary")
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false");

    // Apply category-specific filter
    query = applyCategoryFilter(query, categoryConfig);

    // Apply ordering and limit
    query = query
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(50);

    const { data: jobs, error } = await query;

    if (error) {
      console.error(`[rss category] Supabase error for ${category}:`, error);
      // Return minimal RSS feed instead of error
      const rssXml = buildEmptyRssChannel({
        title: `WorkAnywhere.pro — ${readableName} Remote Jobs`,
        siteUrl,
        description: `Curated ${readableName.toLowerCase()} remote jobs aggregated, deduplicated, and AI-enriched by WorkAnywhere.pro.`,
        buildDate,
      });
      const elapsed = Date.now() - startTime;
      console.log(
        `[rss category] Generated ${category} feed in ${elapsed}ms with 0 jobs (error fallback)`
      );
      return new Response(rssXml, {
        status: 200,
        headers: {
          "Content-Type": "application/rss+xml; charset=utf-8",
          "Cache-Control": "public, max-age=600",
        },
      });
    }

    const validJobs = (jobs || []).filter(
      (job): job is RssJob =>
        job.slug !== null && job.slug !== undefined
    );

    const itemsXml = buildRssItems(validJobs, siteUrl);
    const rssXml = buildRssChannel(
      {
        title: `WorkAnywhere.pro — ${readableName} Remote Jobs`,
        siteUrl,
        description: `Curated ${readableName.toLowerCase()} remote jobs aggregated, deduplicated, and AI-enriched by WorkAnywhere.pro.`,
        buildDate,
      },
      itemsXml
    );
    const elapsed = Date.now() - startTime;
    console.log(
      `[rss category] Generated ${category} feed in ${elapsed}ms with ${validJobs.length} jobs`
    );

    return new Response(rssXml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=600",
      },
    });
  } catch (error) {
    console.error(`[rss category] Unexpected error for ${category}:`, error);
    // Return minimal RSS feed instead of error
    const rssXml = buildEmptyRssChannel({
      title: `WorkAnywhere.pro — ${readableName} Remote Jobs`,
      siteUrl,
      description: `Curated ${readableName.toLowerCase()} remote jobs aggregated, deduplicated, and AI-enriched by WorkAnywhere.pro.`,
      buildDate,
    });
    const elapsed = Date.now() - startTime;
    console.log(
      `[rss category] Generated ${category} feed in ${elapsed}ms with 0 jobs (error fallback)`
    );
    return new Response(rssXml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=600",
      },
    });
  }
}

