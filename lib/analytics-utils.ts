import { createServerClient } from "@/lib/supabase/server";

export async function logJobClick(params: {
  jobId: string;
  jobSlug: string;
  referrer?: string | null;
  userAgent?: string | null;
}) {
  const { jobId, jobSlug, referrer, userAgent } = params;

  try {
    const supabase = createServerClient();

    const { error } = await supabase.from("job_clicks").insert({
      job_id: jobId,
      job_slug: jobSlug,
      referrer: referrer ?? null,
      user_agent: userAgent ?? null,
    });

    if (error) {
      console.error("[job_clicks] Failed to log click:", error.message);
    }
  } catch (err: any) {
    console.error("[job_clicks] Unexpected error logging click:", err?.message || err);
  }
}

