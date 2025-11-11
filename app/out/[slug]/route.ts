import { NextResponse } from "next/server";
import { createServerClient } from "@/lib/supabase/server";
import { logJobClick } from "@/lib/analytics-utils";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const supabase = createServerClient();

  // Fetch job by slug (only what we need)
  const { data: job, error } = await supabase
    .from("jobs")
    .select("id, slug, apply_url")
    .eq("slug", slug)
    .single();

  if (error || !job) {
    console.error("[out] Job not found for slug:", slug, error?.message);
    return NextResponse.json({ error: "Job not found" }, { status: 404 });
  }

  const url = new URL(req.url);
  const referrer = req.headers.get("referer");
  const userAgent = req.headers.get("user-agent");

  // Fire Supabase log (do not block redirect on error)
  logJobClick({
    jobId: job.id,
    jobSlug: job.slug,
    referrer,
    userAgent,
  }).catch((err) => {
    console.error("[out] Failed to log job click:", err);
  });

  // Fire Plausible event (best-effort, non-blocking)
  const plausibleEndpoint =
    process.env.NEXT_PUBLIC_PLAUSIBLE_API_URL ||
    "https://analytics.ajiewibowo.com/api/event";

  const plausiblePayload = {
    name: "job_click",
    url: url.toString(),
    domain:
      process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN || "workanywhere.pro",
    props: {
      slug: job.slug,
    },
  };

  fetch(plausibleEndpoint, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain",
    },
    body: JSON.stringify(plausiblePayload),
  }).catch((err) => {
    console.error("[out] Failed to send Plausible event:", err);
  });

  // Finally redirect to original apply URL
  const targetUrl = job.apply_url;
  if (!targetUrl) {
    return NextResponse.json(
      { error: "Job has no apply_url configured" },
      { status: 400 }
    );
  }

  return NextResponse.redirect(targetUrl, 302);
}
