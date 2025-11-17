import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server-admin";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");

  if (!id) {
    return NextResponse.json(
      { ok: false, error: "Missing id" },
      { status: 400 }
    );
  }

  try {
    const supabase = createClient();

    const { data: job, error } = await supabase
      .from("jobs")
      .select("id, title, source, job_summary, job_perks, skills, enriched_at")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message },
        { status: 500 }
      );
    }

    if (!job) {
      return NextResponse.json(
        { ok: false, error: "Job not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      ok: true,
      job: {
        id: job.id,
        title: job.title,
        source: job.source,
        job_summary: job.job_summary,
        job_perks: job.job_perks,
        skills: job.skills,
        enriched_at: job.enriched_at,
      },
    });
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json(
      { ok: false, error: errorMessage },
      { status: 500 }
    );
  }
}

