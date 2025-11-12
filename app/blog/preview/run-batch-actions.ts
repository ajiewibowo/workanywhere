"use server";

import { runDraftBatch } from "@/app/api/cron/ai-draft-all/route";
import { postDiscord } from "@/lib/discord";

export async function runDraftBatchAction(
  limit = 10,
  statuses = ["draft"],
  mode: "generate" | "rewrite" = "generate",
  force = false
) {
  const res = await runDraftBatch({ limit, status: statuses, mode, force });

  await postDiscord(
    process.env.DISCORD_WEBHOOK_AI_ARTICLES,
    `🧪 UI BatchDraft\n• Mode: ${mode}\n• Processed: ${res.processed}\n• Cost: $${res.totals?.cost_usd ?? 0}`
  );

  return res;
}
