import { getAllDrafts, updateDraft } from "@/lib/repos/articleDraftsRepo";
import { rewriteForReadabilityMarkdown } from "@/lib/ai/readabilityRewrite";
import { estimateCostFromUsage } from "@/lib/ai/cost";
import { wordCount, fleschReadingEase } from "@/lib/content/textQuality";
import { postDiscord } from "@/lib/discord";
import { runRewriteSafety } from "@/lib/programmatic/agent/safety/rewrite_guard";
import { shouldAcceptRewrite } from "@/lib/programmatic/agent/safety/output_gatekeeper";
import { logEditorialEntry } from "@/lib/programmatic/agent/editorial/log-editorial";
import { evaluateRewrite } from "@/lib/programmatic/agent/evaluator/evaluator-md";
import { runQualityPolicy } from "@/lib/programmatic/agent/policy/quality-policy";

export interface RunAiDraftBatchOptions {
  mode: "rewrite";
  limit?: number;
}

export interface RunAiDraftBatchResult {
  ok: boolean;
  processed: number;
  successful: number;
  items: Array<{
    slug: string;
    wc?: number;
    flesch?: number;
    tokens?: { in: number; out: number; total: number };
    cost_usd?: number;
    error?: string;
  }>;
  totals: {
    tokens: { in: number; out: number; total: number };
    cost_usd: number;
  };
  durationMs?: number;
  debug?: any;
  error?: string;
}

/**
 * Core logic for AI Draft batch processing (rewrite mode).
 * This function is reusable by both API routes and VPS worker scripts.
 */
export async function runAiDraftBatch(
  options: RunAiDraftBatchOptions
): Promise<RunAiDraftBatchResult> {
  const { mode, limit = 10 } = options;
  const startedAt = Date.now();

  try {
    // 1. Get drafts with status "ready_for_gpt5"
    const { data: drafts, error: fetchError } = await getAllDrafts();

    if (fetchError) {
      return {
        ok: false,
        error: "Failed to fetch drafts",
        processed: 0,
        successful: 0,
        items: [],
        totals: { tokens: { in: 0, out: 0, total: 0 }, cost_usd: 0 },
        durationMs: Date.now() - startedAt,
      };
    }

    // Filter by status "ready_for_gpt5" and must have draft_md
    const allDrafts = drafts || [];
    const filteredDrafts = allDrafts
      .filter((d) => d.status === "ready_for_gpt5" && d.draft_md)
      .sort((a, b) => {
        const aTime = new Date(a.created_at).getTime();
        const bTime = new Date(b.created_at).getTime();
        return aTime - bTime; // ASC order (oldest first)
      })
      .slice(0, limit);

    if (!Array.isArray(filteredDrafts) || filteredDrafts.length === 0) {
      return {
        ok: true,
        processed: 0,
        successful: 0,
        items: [],
        totals: { tokens: { in: 0, out: 0, total: 0 }, cost_usd: 0 },
        durationMs: Date.now() - startedAt,
        debug: {
          mode,
          limit,
          totalCandidates: 0,
        },
      };
    }

    // 2. Process each draft in rewrite mode
    const items: Array<{
      slug: string;
      wc?: number;
      flesch?: number;
      tokens?: { in: number; out: number; total: number };
      cost_usd?: number;
      error?: string;
    }> = [];

    const successfulSlugs: string[] = [];
    let totalInTokens = 0;
    let totalOutTokens = 0;
    let totalCost = 0;

    for (const draft of filteredDrafts) {
      if (!draft.draft_md) {
        items.push({
          slug: draft.slug,
          error: "draft_md is missing",
        });
        continue;
      }

      // Rewrite mode: simplify existing draft_md
      const rewriteResult = await rewriteForReadabilityMarkdown({
        markdown: draft.draft_md,
        targetFlesch: 60,
        minWords: 400,
      });

      if (!rewriteResult.ok || !rewriteResult.markdown) {
        items.push({
          slug: draft.slug,
          error: rewriteResult.reason || "Failed to rewrite",
        });
        continue;
      }

      // Phase 18 — run evaluator BEFORE safety layer
      const before = draft.draft_md;
      const after = rewriteResult.markdown;
      const evalResult = await evaluateRewrite(before, after);
      const safety = runRewriteSafety(before, after);

      // Combine base reasons (safety + evaluator)
      const reasons: string[] = [
        ...safety.reasons,
        `EvalOverall=${evalResult.overall_score}`,
        ...evalResult.reasons,
      ];

      // Phase 19 — apply Quality Policy (no hard block yet, just tagging)
      const { pass, policyReasons } = runQualityPolicy(evalResult, reasons);
      if (!pass && policyReasons.length > 0) {
        reasons.push(...policyReasons);
      }

      await logEditorialEntry({
        slug: draft.slug,
        before,
        after,
        score: safety.score,
        reasons,
        safety_ok: safety.ok,
      });

      if (!shouldAcceptRewrite(safety)) {
        console.log("[Safety BLOCK]", draft.slug, safety);
        items.push({
          slug: draft.slug,
          error: "safety-block",
        });
        continue;
      }

      const wc = wordCount(rewriteResult.markdown);
      const flesch = fleschReadingEase(rewriteResult.markdown);

      const { error: updateError } = await updateDraft(draft.slug, {
        draft_md: rewriteResult.markdown,
        word_count: wc,
        flesch: flesch,
      });

      if (updateError) {
        items.push({
          slug: draft.slug,
          error: `Failed to update: ${updateError.message}`,
        });
        continue;
      }

      successfulSlugs.push(draft.slug);
      const usage = rewriteResult.usage;
      if (usage) {
        totalInTokens += usage.prompt_tokens || 0;
        totalOutTokens += usage.completion_tokens || 0;
        totalCost += estimateCostFromUsage(usage);
      }

      items.push({
        slug: draft.slug,
        wc,
        flesch,
        tokens: usage
          ? {
              in: usage.prompt_tokens || 0,
              out: usage.completion_tokens || 0,
              total: usage.total_tokens || 0,
            }
          : undefined,
        cost_usd: usage ? estimateCostFromUsage(usage) : undefined,
      });
    }

    // 3. Log to Discord
    await sendBatchDraftLogToDiscord(
      successfulSlugs.length,
      totalCost,
      totalInTokens + totalOutTokens,
      successfulSlugs
    );

    const durationMs = Date.now() - startedAt;

    const debug = {
      mode,
      limit,
      totalCandidates: filteredDrafts.length,
      sample: filteredDrafts.slice(0, 3).map((d) => ({
        id: d.id,
        status: d.status,
        slug: d.slug,
      })),
    };

    return {
      ok: true,
      processed: items.length,
      successful: successfulSlugs.length,
      items,
      totals: {
        tokens: {
          in: totalInTokens,
          out: totalOutTokens,
          total: totalInTokens + totalOutTokens,
        },
        cost_usd: totalCost,
      },
      durationMs,
      debug,
    };
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error("[runAiDraftBatch] Error:", error);

    return {
      ok: false,
      error: error.message || "Unknown error",
      processed: 0,
      successful: 0,
      items: [],
      totals: { tokens: { in: 0, out: 0, total: 0 }, cost_usd: 0 },
      durationMs,
    };
  }
}

/**
 * Helper function to send batch draft log to Discord
 */
async function sendBatchDraftLogToDiscord(
  processed: number,
  totalCost: number,
  totalTokens: number,
  slugs: string[]
) {
  const webhookUrl =
    process.env.DISCORD_WEBHOOK_AI_ARTICLES ||
    process.env.DISCORD_CRON_WEBHOOK_URL ||
    process.env.DISCORD_WEBHOOK_URL;

  const message = [
    "📝 AI Draft (Batch)",
    `Processed: ${processed} | Cost: $${totalCost.toFixed(5)} | Tokens: ${totalTokens}`,
    `Ready for GPT-5: ${slugs.slice(0, 10).join(", ")}${
      slugs.length > 10 ? ` (+${slugs.length - 10} more)` : ""
    }`,
  ].join("\n");

  await postDiscord(webhookUrl, message);
}
