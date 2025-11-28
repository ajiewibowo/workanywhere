import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/site";
import { subDays } from "date-fns";

/**
 * GET /api/microworkers/linkedin-jobs
 * Public API endpoint for external tools (e.g., Microworkers LinkedIn campaign)
 * Returns a list of current remote job postings
 *
 * Response format:
 * {
 *   "jobs": [
 *     {
 *       "id": "uuid",
 *       "title": "Senior Backend Engineer",
 *       "companyName": "Acme Corp",
 *       "slug": "senior-backend-engineer-123",
 *       "companySlug": "acme-corp",
 *       "url": "https://www.workanywhere.pro/jobs/senior-backend-engineer-123"
 *     }
 *   ]
 * }
 */

// Force dynamic rendering to ensure fresh data
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const supabase = createServerClient();
    const siteUrl = getSiteUrl();

    // Calculate cutoff dates for filtering old jobs
    const now = new Date();
    const cutoffAggregator = subDays(now, 90); // 3 months for aggregator jobs
    const cutoffAts = subDays(now, 180); // 6 months for ATS jobs

    // Fetch current, public remote jobs
    const { data: jobRows, error } = await supabase
      .from("jobs")
      .select(
        `
        id,
        title,
        slug,
        company,
        is_ats,
        posted_at,
        source_posted_at,
        companies (
          name,
          slug
        )
      `
      )
      // Only jobs with slugs (published jobs)
      .not("slug", "is", null)
      // Exclude duplicates
      .or("is_duplicate_of_ats.is.null,is_duplicate_of_ats.eq.false")
      // Filter out old jobs (same logic as main getJobs function)
      .or(
        [
          `is_ats.eq.true,source_posted_at.gte.${cutoffAts.toISOString()}`,
          `is_ats.eq.true,posted_at.gte.${cutoffAts.toISOString()}`,
          `is_ats.eq.false,source_posted_at.gte.${cutoffAggregator.toISOString()}`,
          `is_ats.eq.false,posted_at.gte.${cutoffAggregator.toISOString()}`,
        ].join(",")
      )
      // Sort by newest first
      .order("posted_at", { ascending: false, nullsFirst: false })
      // Limit to 100 jobs
      .limit(100);

    if (error) {
      console.error("[microworkers_linkedin_api] Supabase error:", error);
      return NextResponse.json(
        { jobs: [], error: "Failed to fetch jobs" },
        { status: 500 }
      );
    }

    if (!jobRows || jobRows.length === 0) {
      return NextResponse.json({ jobs: [] });
    }

    // Transform to API response format
    const jobs = jobRows.map((job: any) => {
      const company = job.companies;
      const companyName = company?.name ?? job.company ?? "Unknown Company";
      const companySlug = company?.slug ?? null;

      return {
        id: job.id,
        title: job.title,
        companyName,
        slug: job.slug,
        companySlug,
        url: `${siteUrl}/jobs/${job.slug}`,
      };
    });

    return NextResponse.json({ jobs });
  } catch (error) {
    console.error("[microworkers_linkedin_api] Unexpected error:", error);
    return NextResponse.json(
      { jobs: [], error: "Internal server error" },
      { status: 500 }
    );
  }
}
