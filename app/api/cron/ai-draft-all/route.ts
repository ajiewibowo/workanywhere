import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";
import { getAllDrafts, updateDraft } from "@/lib/repos/articleDraftsRepo";
import { withUsage, extractText } from "@/lib/ai/withUsage";
import { rewriteForReadabilityMarkdown } from "@/lib/ai/readabilityRewrite";
import OpenAI from "openai";
import { estimateCostFromUsage } from "@/lib/ai/cost";
import { wordCount, fleschReadingEase } from "@/lib/content/textQuality";
import { postDiscord } from "@/lib/discord";
import { runRewriteSafety } from "@/lib/programmatic/agent/safety/rewrite_guard";
import { shouldAcceptRewrite } from "@/lib/programmatic/agent/safety/output_gatekeeper";

export const runtime = "nodejs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const model =
  process.env.AI_ENGINE_DRAFT || process.env.AI_ENGINE_OUTLINE || "gpt-4o-mini";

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
    `Ready for GPT-5: ${slugs.slice(0, 10).join(", ")}${slugs.length > 10 ? ` (+${slugs.length - 10} more)` : ""}`,
  ].join("\n");

  await postDiscord(webhookUrl, message);
}

/**
 * Generate mini draft for a single draft (extracted logic)
 */
async function generateMiniDraftForDraft(
  draft: {
    slug: string;
    topic: string;
    outline: string;
    note: string | null;
  }
): Promise<{
  ok: boolean;
  draftMd?: string;
  wordCount?: number;
  flesch?: number;
  tokens?: { in: number; out: number; total: number };
  costUsd?: number;
  error?: string;
}> {
  try {
    // Parse outline
    let outlineJson: { title: string; sections: Array<{ h2: string; desc: string }> };
    try {
      outlineJson = JSON.parse(draft.outline);
    } catch (e) {
      return {
        ok: false,
        error: "Invalid outline JSON",
      };
    }

    // Build prompt
    const outlineText = outlineJson.sections
      .map((s) => `## ${s.h2}\n${s.desc}`)
      .join("\n\n");

    const prompt = `Using the outline below, write a concise draft (max 600 words) in Markdown.
Keep it structured, short, factual, and readable.
Focus on actionable insights and clarity.

Outline:
# ${outlineJson.title}

${outlineText}`;

    // Call GPT-4o-mini
    const result = await withUsage((client) =>
      client.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are a professional content writer. Write clear, concise, and factual content in Markdown format.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
      })
    );

    if (!result.ok || !result.data) {
      return {
        ok: false,
        error: result.reason || "Failed to generate draft",
      };
    }

    const draftMd = extractText(result.data);
    if (!draftMd) {
      return {
        ok: false,
        error: "Empty response from AI",
      };
    }

    // Check if low_sample and add editor note
    let finalDraftMd = draftMd;
    const note = draft.note || "";
    const lowSampleMatch = note.match(/jobs:(\d+)/);
    const jobsCount = lowSampleMatch ? parseInt(lowSampleMatch[1], 10) : null;
    const windowMatch = note.match(/window:(\d+)/);
    const windowDays = windowMatch ? parseInt(windowMatch[1], 10) : null;

    if (jobsCount !== null && jobsCount < 5 && windowDays !== null) {
      const editorNote = `_Editor note: low-sample grounding (<=${jobsCount} jobs in ${windowDays}d). Consider widening the timeframe or simplifying claims._\n\n`;
      finalDraftMd = editorNote + draftMd;
    }

    // Calculate metrics
    const wc = wordCount(finalDraftMd);
    const flesch = fleschReadingEase(finalDraftMd);

    // Calculate cost
    const tokens = result.usage
      ? {
          in: result.usage.prompt_tokens || 0,
          out: result.usage.completion_tokens || 0,
          total: result.usage.total_tokens || 0,
        }
      : { in: 0, out: 0, total: 0 };
    const costUsd = result.usage ? estimateCostFromUsage(result.usage) : 0;

    return {
      ok: true,
      draftMd: finalDraftMd,
      wordCount: wc,
      flesch,
      tokens,
      costUsd,
    };
  } catch (error: any) {
    return {
      ok: false,
      error: error.message || "Unknown error",
    };
  }
}

export async function runDraftBatch(params: {
  status?: string[] | string;
  limit?: number;
  mode?: "generate" | "rewrite";
  force?: boolean;
}) {
  // normalize incoming statuses
  function normalizeStatuses(input?: string[] | string): string[] {
    if (!input) return [];
    if (Array.isArray(input)) return input.filter(Boolean).map(s => String(s).trim()).filter(Boolean);
    // string case: support comma-separated
    return String(input).split(",").map(s => s.trim()).filter(Boolean);
  }

  const rawStatuses = normalizeStatuses(params.status);
  const statusArray = rawStatuses.length ? rawStatuses : ["draft","ready_for_gpt5"]; // defaults
  const statusLabel = statusArray.join(",");
  const limit = params.limit ?? 10;
  const mode = params.mode ?? "generate";
  const force = params.force ?? false;

  const startedAt = Date.now();

  try {
    // 1. Get drafts with status filter
    const { data: drafts, error: fetchError } = await getAllDrafts();

    if (fetchError) {
      return {
        ok: false,
        error: "Failed to fetch drafts",
        details: fetchError,
      };
    }

    // Filter by status array and limit
    const allDrafts = drafts || [];
    let filteredDrafts = allDrafts
      .filter((d) => statusArray.includes(d.status))
      .sort((a, b) => {
        const aTime = new Date(a.created_at).getTime();
        const bTime = new Date(b.created_at).getTime();
        return aTime - bTime; // ASC order
      })
      .slice(0, limit);

    if (!Array.isArray(filteredDrafts) || filteredDrafts.length === 0) {
      if ((params.force ?? false) === true) {
        // Re-query or reselect without status filter as a fallback
        const fallback = allDrafts.slice(0, params.limit ?? 10);
        if (Array.isArray(fallback) && fallback.length > 0) {
          filteredDrafts = fallback;
        }
      }
    }

    if (!Array.isArray(filteredDrafts) || filteredDrafts.length === 0) {
      return {
        ok: true,
        processed: 0,
        items: [],
        totals: { tokens: { in: 0, out: 0, total: 0 }, cost_usd: 0 },
        message: `No drafts match status=${statusLabel}`,
        debug: { receivedStatus: params.status, normalized: statusArray },
      };
    }

    // 2. Process each draft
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
      if (mode === "generate") {
        // Generate mode: create mini draft from outline
        if (draft.status === "draft") {
          // Generate mini draft
          const result = await generateMiniDraftForDraft({
            slug: draft.slug,
            topic: draft.topic,
            outline: draft.outline,
            note: draft.note,
          });

          if (!result.ok) {
            items.push({
              slug: draft.slug,
              error: result.error || "Failed to generate draft",
            });
            continue;
          }

          // Update draft in database
          const { error: updateError } = await updateDraft(draft.slug, {
            draft_md: result.draftMd!,
            word_count: result.wordCount!,
            flesch: result.flesch!,
            status: "ready_for_gpt5",
          });

          if (updateError) {
            items.push({
              slug: draft.slug,
              error: `Failed to update: ${updateError.message}`,
            });
            continue;
          }

          // Track success
          successfulSlugs.push(draft.slug);
          totalInTokens += result.tokens?.in || 0;
          totalOutTokens += result.tokens?.out || 0;
          totalCost += result.costUsd || 0;

          items.push({
            slug: draft.slug,
            wc: result.wordCount,
            flesch: result.flesch,
            tokens: result.tokens,
            cost_usd: result.costUsd,
          });
        } else if (draft.status === "ready_for_gpt5") {
          // Skip unless force=1
          if (!force) {
            items.push({
              slug: draft.slug,
              error: "Already ready_for_gpt5 (use force=1 to regenerate)",
            });
            continue;
          }
          // Force regenerate
          const result = await generateMiniDraftForDraft({
            slug: draft.slug,
            topic: draft.topic,
            outline: draft.outline,
            note: draft.note,
          });

          if (!result.ok) {
            items.push({
              slug: draft.slug,
              error: result.error || "Failed to generate draft",
            });
            continue;
          }

          const { error: updateError } = await updateDraft(draft.slug, {
            draft_md: result.draftMd!,
            word_count: result.wordCount!,
            flesch: result.flesch!,
          });

          if (updateError) {
            items.push({
              slug: draft.slug,
              error: `Failed to update: ${updateError.message}`,
            });
            continue;
          }

          successfulSlugs.push(draft.slug);
          totalInTokens += result.tokens?.in || 0;
          totalOutTokens += result.tokens?.out || 0;
          totalCost += result.costUsd || 0;

          items.push({
            slug: draft.slug,
            wc: result.wordCount,
            flesch: result.flesch,
            tokens: result.tokens,
            cost_usd: result.costUsd,
          });
        }
      } else if (mode === "rewrite") {
        // Rewrite mode: simplify existing draft_md
        if (draft.status === "ready_for_gpt5" && draft.draft_md) {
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

          // Safety check: before vs after
          const before = draft.draft_md;
          const after = rewriteResult.markdown;
          const safety = runRewriteSafety(before, after);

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
            tokens: usage ? {
              in: usage.prompt_tokens || 0,
              out: usage.completion_tokens || 0,
              total: usage.total_tokens || 0,
            } : undefined,
            cost_usd: usage ? estimateCostFromUsage(usage) : undefined,
          });
        } else {
          items.push({
            slug: draft.slug,
            error: "Rewrite mode requires status=ready_for_gpt5 and draft_md exists",
          });
        }
      }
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
      mode: params.mode,
      limit: params.limit,
      force: params.force === true,
      statusArray,
      totalCandidates: Array.isArray(filteredDrafts) ? filteredDrafts.length : 0,
      sample: Array.isArray(filteredDrafts) ? filteredDrafts.slice(0, 3).map(d => ({ id: d.id, status: d.status, slug: d.slug })) : [],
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
    console.error("[ai-draft-all] Error:", error);

    return {
      ok: false,
      error: error.message || "Unknown error",
      durationMs,
    };
  }
}

function normalizeBool(v?: string | null): boolean {
  if (!v) return false;
  const s = v.trim().toLowerCase();
  return s === "1" || s === "true" || s === "yes";
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const limit = parseInt(url.searchParams.get("limit") || "10", 10);
  const qpStatus = url.searchParams.getAll("status"); // repeated ?status=a&status=b
  let status: string[] | string | undefined = qpStatus;
  if (qpStatus.length === 1 && qpStatus[0]?.includes(",")) {
    status = qpStatus[0]; // will be split by normalizeStatuses
  }
  const mode = (url.searchParams.get("mode") || "generate") as "generate" | "rewrite";
  const force = normalizeBool(url.searchParams.get("force"));

  const result = await runDraftBatch({ status, limit, mode, force });

  return NextResponse.json(result);
}

