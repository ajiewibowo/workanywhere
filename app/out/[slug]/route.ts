import { redirect } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { logJobClick } from "@/lib/analytics-utils";
import { buildApplyUrl } from "@/lib/jobs/buildApplyUrl";

export const runtime = "nodejs";

export async function GET(
  req: Request,
  { params }: { params: Promise<Record<string, string>> }
) {
  const { slug } = await params;
  const supabase = createServerClient();

  // Fetch job by slug with company join (for Ashby URL building)
  const { data: job, error } = await supabase
    .from("jobs")
    .select(`
      id, slug, apply_url,
      source, source_job_id,
      ats_provider, ashby_id, ats_key, company_slug,
      companies (
        id,
        ats_provider,
        ats_key
      )
    `)
    .eq("slug", slug)
    .single();

  if (error || !job) {
    console.error("[out] Job not found for slug:", slug, error?.message);
    return redirect("/jobs");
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

  // PRIORITY 1: use apply_url from DB
  let applyUrl = job.apply_url as string | null;

  // PRIORITY 2: fallback to buildApplyUrl()
  if (!applyUrl) {
    const company = Array.isArray(job.companies) ? job.companies[0] : job.companies;
    applyUrl = buildApplyUrl({
      ats_provider: job.ats_provider || company?.ats_provider,
      source: job.source,
      ashby_id: job.ashby_id,
      source_job_id: job.source_job_id,
      ats_key: job.ats_key,
      company_ats_key: company?.ats_key,
      company_slug: job.company_slug,
      apply_url: job.apply_url,
    });
  }

  // If still no valid URL, gracefully fallback
  if (!applyUrl) {
    return redirect(`/jobs/${slug}`);
  }

  return redirect(applyUrl);
}
