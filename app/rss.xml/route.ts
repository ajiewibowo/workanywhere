import { createServerClient } from "@/lib/supabase/server";
import {
  type RssJob,
  getSiteUrl,
  buildRssChannel,
  buildEmptyRssChannel,
  buildRssItems,
} from "@/lib/rss/build-rss";

export const runtime = "nodejs";

export async function GET() {
  const startTime = Date.now();
  const buildDate = new Date();
  const siteUrl = getSiteUrl();

  try {
    const supabase = createServerClient();

    const { data: jobs, error } = await supabase
      .from("jobs")
      .select("slug, title, company, location, posted_at, job_summary")
      .not("slug", "is", null)
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      .order("posted_at", { ascending: false, nullsFirst: false })
      .limit(50);

    if (error) {
      console.error("[rss.xml] Supabase error:", error);
      // Return minimal RSS feed instead of error
      const rssXml = buildEmptyRssChannel({
        title: "WorkAnywhere.pro — Latest Remote Jobs",
        siteUrl,
        description:
          "Curated remote jobs aggregated, deduplicated, and AI-enriched by WorkAnywhere.pro.",
        buildDate,
      });
      const elapsed = Date.now() - startTime;
      console.log(
        `[rss.xml] Generated in ${elapsed}ms with 0 jobs (error fallback)`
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
        title: "WorkAnywhere.pro — Latest Remote Jobs",
        siteUrl,
        description:
          "Curated remote jobs aggregated, deduplicated, and AI-enriched by WorkAnywhere.pro.",
        buildDate,
      },
      itemsXml
    );
    const elapsed = Date.now() - startTime;
    console.log(
      `[rss.xml] Generated in ${elapsed}ms with ${validJobs.length} jobs`
    );

    return new Response(rssXml, {
      status: 200,
      headers: {
        "Content-Type": "application/rss+xml; charset=utf-8",
        "Cache-Control": "public, max-age=600",
      },
    });
  } catch (error) {
    console.error("[rss.xml] Unexpected error:", error);
    // Return minimal RSS feed instead of error
    const rssXml = buildEmptyRssChannel({
      title: "WorkAnywhere.pro — Latest Remote Jobs",
      siteUrl,
      description:
        "Curated remote jobs aggregated, deduplicated, and AI-enriched by WorkAnywhere.pro.",
      buildDate,
    });
    const elapsed = Date.now() - startTime;
    console.log(
      `[rss.xml] Generated in ${elapsed}ms with 0 jobs (error fallback)`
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

