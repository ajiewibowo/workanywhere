// lib/social/queue.ts
// Helper for queueing social media posts to Buffer
// Usage: queueSocialPost({ platform: "linkedin", content: "...", scheduledFor: new Date() })

import { getSupabaseAdmin } from "@/lib/supabase-client";

export type SocialPlatform = "linkedin" | "twitter";

export interface QueueSocialPostParams {
  platform: SocialPlatform;
  content: string;
  scheduledFor: Date;
}

export async function queueSocialPost(params: QueueSocialPostParams) {
  const { platform, content, scheduledFor } = params;

  if (!content || content.trim().length === 0) {
    throw new Error("Content cannot be empty");
  }

  const supabaseAdmin = getSupabaseAdmin();

  const { data, error } = await supabaseAdmin
    .from("social_post_queue")
    .insert({
      platform,
      content,
      scheduled_for: scheduledFor.toISOString(),
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    console.error("[social_queue] Failed to insert queue", error);
    throw error;
  }

  console.log(
    `[social_queue] Queued post for ${platform} at ${scheduledFor.toISOString()} (id=${data.id})`
  );

  return data;
}
