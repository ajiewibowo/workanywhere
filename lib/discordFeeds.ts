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

