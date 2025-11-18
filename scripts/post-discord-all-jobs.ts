// scripts/post-discord-all-jobs.ts
// CLI script untuk posting job baru ke Discord channel #all-jobs
// Usage: tsx scripts/post-discord-all-jobs.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getSupabaseAdmin } from "@/lib/supabase-client";
import { postDiscord } from "@/lib/discord";
import {
  getDiscordAllJobsFeedConfig,
  getNewJobsSince,
  type NewJob,
} from "@/lib/discordFeeds";
import { getSiteUrl } from "@/lib/site";

/**
 * Build Discord message for a single job
 */
function buildJobMessage(job: NewJob): string {
  const baseUrl = getSiteUrl();
  const jobUrl = `${baseUrl}/jobs/${job.slug}`;

  const companyPart = job.company ? ` at ${job.company}` : "";
  const locationPart = job.location ? `\n🌍 ${job.location}` : "";

  return `**${job.title}**${companyPart}${locationPart}\n${jobUrl}`;
}

async function main() {
  const jobName = "discord-all-jobs";
  const startedAt = Date.now();

  console.log(`[${jobName}] Starting Discord job feed...`);

  try {
    // Get feed configuration
    const config = await getDiscordAllJobsFeedConfig();
    if (!config) {
      console.log(
        `[${jobName}] No enabled feed config found (name='all'). Skipping.`
      );
      return;
    }

    console.log(
      `[${jobName}] Feed config found: ${config.name}, last_posted_at: ${config.lastPostedAt || "null"}`
    );

    // Get new jobs since last_posted_at
    const jobs = await getNewJobsSince(config.lastPostedAt, 50);
    if (!jobs.length) {
      console.log(`[${jobName}] No new jobs to post.`);
      return;
    }

    console.log(`[${jobName}] Found ${jobs.length} new jobs to post.`);

    // Track the latest posted_at to update after all jobs are sent
    let lastPostedAt = config.lastPostedAt;

    // Post each job to Discord
    for (const job of jobs) {
      const message = buildJobMessage(job);
      const result = await postDiscord(config.webhookUrl, message);

      if (!result.ok && !result.skipped) {
        console.error(
          `[${jobName}] Failed to post job ${job.id} (${job.title})`
        );
        // Continue with other jobs even if one fails
      } else {
        console.log(`[${jobName}] Posted: ${job.title} at ${job.company}`);
      }

      // Update lastPostedAt to this job's posted_at
      lastPostedAt = job.posted_at;

      // Rate limiting: wait 500ms between posts to avoid Discord rate limits
      await new Promise((resolve) => setTimeout(resolve, 500));
    }

    // Update last_posted_at in discord_job_feeds
    const supabase = getSupabaseAdmin();
    const { error: updateError } = await supabase
      .from("discord_job_feeds")
      .update({
        last_posted_at: lastPostedAt,
        updated_at: new Date().toISOString(),
      })
      .eq("id", config.id);

    if (updateError) {
      console.error(
        `[${jobName}] Failed to update last_posted_at:`,
        updateError
      );
      throw updateError;
    }

    const durationMs = Date.now() - startedAt;

    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    console.log(`[${jobName}]   Jobs posted: ${jobs.length}`);
    console.log(`[${jobName}]   Updated last_posted_at to: ${lastPostedAt}`);
    console.log(
      `[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`
    );
    console.log(`[${jobName}] ──────────────────────────────────────`);

    console.log(`[${jobName}] ✅ All steps completed successfully`);
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error(`[${jobName}] ❌ Error:`, error);

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[discord-all-jobs] ❌ Unhandled error:", err);
  process.exit(1);
});

