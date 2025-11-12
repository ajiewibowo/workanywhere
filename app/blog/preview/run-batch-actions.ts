"use server";

import { runDraftBatch } from "@/app/api/cron/ai-draft-all/route";
import { postDiscord } from "@/lib/discord";

export async function runDraftBatchAction({
  limit = 10,
  mode = "generate",
  force = false,
}: {
  limit?: number;
  mode?: "generate" | "rewrite";
  force?: boolean;
}) {
  const res = await runDraftBatch({
    status: ["draft", "ready_for_gpt5"],
    limit,
    mode,
    force,
  });

  await postDiscord(
    process.env.DISCORD_WEBHOOK_AI_ARTICLES,
    `🧪 UI BatchDraft\n• Mode: ${mode}\n• Processed: ${res.processed}\n• Cost: $${res.totals?.cost_usd ?? 0}`
  );

  return res;
}
