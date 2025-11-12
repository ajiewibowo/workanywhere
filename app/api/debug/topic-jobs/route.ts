import { NextResponse } from "next/server";
import { isAuthorized } from "@/app/api/cron/_helpers";
import { getTopicJobsForOutline } from "@/lib/repos/jobsRepo";

export const runtime = "nodejs";

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const topic = url.searchParams.get("topic");
  const days = parseInt(url.searchParams.get("days") || "14", 10);
  const limit = parseInt(url.searchParams.get("limit") || "5", 10);

  if (!topic) {
    return NextResponse.json(
      { error: "Missing topic parameter" },
      { status: 400 }
    );
  }

  try {
    const { jobs, source, windowDays, keywords } = await getTopicJobsForOutline(
      topic,
      {
        strictDays: days,
      }
    );

    const sample = jobs.slice(0, limit).map((j) => ({
      company: j.company || "Unknown",
      title: j.title || "N/A",
    }));

    return NextResponse.json({
      ok: true,
      topic,
      days,
      count: jobs.length,
      sample,
      keywordsUsed: keywords,
      sourceTried: source,
      windowDays,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        ok: false,
        error: error.message || "Unknown error",
      },
      { status: 500 }
    );
  }
}

