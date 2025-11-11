import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";

/**
 * GET /api/seo-jobs
 * Returns recent job slugs for SEO health check purposes
 * Query params:
 *   - limit: number of jobs to return (default: 5, max: 20)
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get("limit");
    const limit = Math.min(
      Math.max(1, parseInt(limitParam || "5", 10)),
      20 // Max 20 jobs
    );

    const supabase = createServerClient();

    // Fetch recent jobs with slug, ordered by created_at desc
    // Filter out jobs without slug and duplicates
    const { data, error } = await supabase
      .from("jobs")
      .select("slug")
      .not("slug", "is", null)
      .order("created_at", { ascending: false })
      .limit(limit * 2); // Fetch more to account for potential duplicates

    if (error) {
      console.error("[SEO-JOBS] Error fetching jobs:", error);
      return NextResponse.json({ jobs: [] }, { status: 200 });
    }

    // Filter out duplicates and null slugs, then limit
    const uniqueSlugs = Array.from(
      new Set(
        (data || [])
          .map((j) => j?.slug)
          .filter((slug): slug is string => typeof slug === "string" && slug.length > 0)
      )
    ).slice(0, limit);

    return NextResponse.json(
      { jobs: uniqueSlugs.map((slug) => ({ slug })) },
      { status: 200 }
    );
  } catch (error) {
    console.error("[SEO-JOBS] Unexpected error:", error);
    return NextResponse.json(
      { jobs: [] },
      { status: 200 } // Return empty array instead of error to avoid breaking health check
    );
  }
}

