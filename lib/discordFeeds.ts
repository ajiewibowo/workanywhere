import { getSupabaseAdmin } from "@/lib/supabase-client";

export interface DiscordJobFeedConfig {
  id: string;
  name: string;
  webhookUrl: string;
  lastPostedAt: string | null;
}

export interface NewJob {
  id: string;
  title: string;
  company: string;
  location: string | null;
  slug: string;
  company_slug: string | null;
  posted_at: string;
}

/**
 * Get Discord feed configuration for 'all' jobs feed
 */
export async function getDiscordAllJobsFeedConfig(): Promise<DiscordJobFeedConfig | null> {
  const supabase = getSupabaseAdmin();

  const { data, error } = await supabase
    .from("discord_job_feeds")
    .select("id, name, webhook_url, last_posted_at")
    .eq("name", "all")
    .eq("is_enabled", true)
    .maybeSingle();

  if (error || !data) {
    if (error) {
      console.error("[discordFeeds] Error fetching feed config:", error);
    }
    return null;
  }

  return {
    id: data.id,
    name: data.name,
    webhookUrl: data.webhook_url,
    lastPostedAt: data.last_posted_at,
  };
}

/**
 * Get new jobs since last_posted_at
 * Orders by posted_at ascending (oldest first) so jobs are sent in chronological order
 */
export async function getNewJobsSince(
  lastPostedAt: string | null,
  limit = 50
): Promise<NewJob[]> {
  const supabase = getSupabaseAdmin();

  let query = supabase
    .from("jobs")
    .select("id, title, company, location, slug, company_slug, posted_at")
    .order("posted_at", { ascending: true }) // asc supaya dikirim berurutan lama → baru
    .limit(limit);

  if (lastPostedAt) {
    query = query.gt("posted_at", lastPostedAt);
  }

  const { data, error } = await query;

  if (error) {
    console.error("[discordFeeds] Error fetching new jobs:", error);
    return [];
  }

  if (!data) {
    return [];
  }

  // Filter out jobs without slugs (they can't be linked)
  return data
    .filter((job) => job.slug != null && job.slug.trim() !== "")
    .map((job) => ({
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      slug: job.slug!,
      company_slug: job.company_slug,
      posted_at: job.posted_at,
    }));
}

/**
 * Get daily summary of Discord job feed runs for the last 24 hours
 * Used for daily Discord reports
 */
export async function getDiscordJobFeedDailySummary() {
  const supabase = getSupabaseAdmin();
  const now = new Date();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000); // last 24h, UTC

  const { data, error } = await supabase
    .from("discord_job_feed_runs")
    .select("run_at, jobs_found, jobs_posted, errors, ok, last_posted_at")
    .eq("feed_name", "all")
    .gte("run_at", since.toISOString())
    .order("run_at", { ascending: true });

  if (error || !data || data.length === 0) {
    return {
      hasData: false,
    };
  }

  const runs = data;
  const runsCount = runs.length;
  const errorsCount = runs.filter((r) => r.errors > 0 || !r.ok).length;
  const jobsPostedTotal = runs.reduce((sum, r) => sum + (r.jobs_posted ?? 0), 0);
  const lastRunAt = runs[runs.length - 1].run_at;
  const lastJobSyncedAt =
    runs
      .map((r) => r.last_posted_at)
      .filter(Boolean)
      .slice(-1)[0] ?? null;

  return {
    hasData: true,
    runsCount,
    errorsCount,
    jobsPostedTotal,
    lastRunAt,
    lastJobSyncedAt,
  };
}

