// cli/linkedin-worker.ts
// Worker for processing LinkedIn posts from social_post_queue via Buffer
// Usage: tsx cli/linkedin-worker.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { getSupabaseAdmin } from "@/lib/supabase-client";
import { sendToBufferLinkedIn } from "@/lib/social/bufferClient";

const DEFAULT_BATCH_LIMIT = Number(
  process.env.LINKEDIN_WORKER_BATCH_LIMIT || 5
);
const LINKEDIN_WORKER_ENABLED =
  process.env.LINKEDIN_WORKER_ENABLED !== "false"; // default ON

export async function processLinkedInQueue() {
  if (!LINKEDIN_WORKER_ENABLED) {
    console.log("[linkedin_worker] Disabled via env flag");
    return;
  }

  console.log("[linkedin_worker] Start processing queue...");

  const supabaseAdmin = getSupabaseAdmin();
  const nowIso = new Date().toISOString();

  const { data: pendingPosts, error } = await supabaseAdmin
    .from("social_post_queue")
    .select("*")
    .eq("platform", "linkedin")
    .eq("status", "pending")
    .lte("scheduled_for", nowIso)
    .order("scheduled_for", { ascending: true })
    .limit(DEFAULT_BATCH_LIMIT);

  if (error) {
    console.error("[linkedin_worker] Failed to fetch pending posts", error);
    throw error;
  }

  if (!pendingPosts || pendingPosts.length === 0) {
    console.log("[linkedin_worker] No pending posts to process.");
    return;
  }

  console.log(
    `[linkedin_worker] Found ${pendingPosts.length} pending posts to process`
  );

  for (const post of pendingPosts) {
    const id = post.id;
    const content: string = post.content;
    const scheduledFor = post.scheduled_for
      ? new Date(post.scheduled_for)
      : new Date();

    console.log(
      `[linkedin_worker] Processing post id=${id} scheduled_for=${scheduledFor.toISOString()}`
    );

    try {
      const { updateId } = await sendToBufferLinkedIn({
        text: content,
        scheduledFor,
      });

      const { error: updateError } = await supabaseAdmin
        .from("social_post_queue")
        .update({
          status: "sent",
          buffer_update_id: updateId,
          error: null,
        })
        .eq("id", id);

      if (updateError) {
        console.error(
          `[linkedin_worker] Failed to update status for id=${id}`,
          updateError
        );
      } else {
        console.log(
          `[linkedin_worker] Marked post id=${id} as sent (buffer_update_id=${updateId})`
        );
      }
    } catch (err: any) {
      const message = err?.message || String(err);
      console.error(`[linkedin_worker] Failed to send post id=${id}`, err);

      const { error: updateError } = await supabaseAdmin
        .from("social_post_queue")
        .update({
          status: "failed",
          error: message,
        })
        .eq("id", id);

      if (updateError) {
        console.error(
          `[linkedin_worker] Failed to mark post as failed id=${id}`,
          updateError
        );
      }
    }
  }

  console.log("[linkedin_worker] Done processing batch.");
}

// CLI entry point
if (require.main === module) {
  processLinkedInQueue()
    .then(() => {
      console.log("[linkedin_worker] Finished successfully");
      process.exit(0);
    })
    .catch((err) => {
      console.error("[linkedin_worker] Fatal error", err);
      process.exit(1);
    });
}
