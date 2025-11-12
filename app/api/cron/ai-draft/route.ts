import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";
import { getDraftByTopic, updateDraft } from "@/lib/repos/articleDraftsRepo";
import { withUsage, extractText } from "@/lib/ai/withUsage";
import OpenAI from "openai";
import { estimateCostFromUsage } from "@/lib/ai/cost";
import { wordCount, fleschReadingEase } from "@/lib/content/textQuality";
import { postDiscord } from "@/lib/discord";

export const runtime = "nodejs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const model =
  process.env.AI_ENGINE_DRAFT || process.env.AI_ENGINE_OUTLINE || "gpt-4o-mini";

async function sendAIDraftLogToDiscord(
  topic: string,
  wordCount: number,
  flesch: number,
  status: string,
  cost?: number,
  tokens?: number
) {
  const webhookUrl =
    process.env.DISCORD_WEBHOOK_AI_ARTICLES ||
    process.env.DISCORD_CRON_WEBHOOK_URL ||
    process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn("[ai-draft] Discord webhook not set, skipping log");
    return;
  }

  const costStr = cost !== undefined ? ` | Cost: $${cost.toFixed(5)}` : "";
  const tokensStr = tokens !== undefined ? ` | Tokens: ${tokens}` : "";

  const message = [
    "📝 AI Draft",
    `Topic: ${topic}`,
    `WordCount: ${wordCount}`,
    `Flesch: ${flesch.toFixed(1)}`,
    `Status: ${status}${costStr}${tokensStr}`,
  ].join("\n");

  await postDiscord(webhookUrl, message);
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const topic = url.searchParams.get("topic");

  if (!topic) {
    return NextResponse.json(
      { error: "Missing topic parameter" },
      { status: 400 }
    );
  }

  const startedAt = Date.now();

  try {
    // 1. Get draft by topic
    const { data: draft, error: fetchError } = await getDraftByTopic(topic);

    if (fetchError || !draft) {
      await sendAIDraftLogToDiscord(topic, 0, 0, "ERROR: Draft not found");
      return NextResponse.json(
        {
          ok: false,
          error: "Draft not found for this topic. Run /api/cron/ai-outline first.",
        },
        { status: 404 }
      );
    }

    if (draft.draft_md) {
      return NextResponse.json({
        ok: true,
        message: "Draft already exists",
        draft,
      });
    }

    // 2. Parse outline
    let outlineJson: { title: string; sections: Array<{ h2: string; desc: string }> };
    try {
      outlineJson = JSON.parse(draft.outline);
    } catch (e) {
      await sendAIDraftLogToDiscord(topic, 0, 0, "ERROR: Invalid outline JSON");
      return NextResponse.json(
        {
          ok: false,
          error: "Invalid outline JSON",
        },
        { status: 500 }
      );
    }

    // 3. Call GPT-4o-mini to generate draft
    const outlineText = outlineJson.sections
      .map((s) => `## ${s.h2}\n${s.desc}`)
      .join("\n\n");

    const prompt = `Using the outline below, write a concise draft (max 600 words) in Markdown.
Keep it structured, short, factual, and readable.
Focus on actionable insights and clarity.

Outline:
# ${outlineJson.title}

${outlineText}`;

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
      await sendAIDraftLogToDiscord(topic, 0, 0, `ERROR: ${result.reason}`);
      return NextResponse.json(
        {
          ok: false,
          error: result.reason || "Failed to generate draft",
        },
        { status: 500 }
      );
    }

    const draftMd = extractText(result.data);
    if (!draftMd) {
      await sendAIDraftLogToDiscord(topic, 0, 0, "ERROR: Empty response");
      return NextResponse.json(
        { ok: false, error: "Empty response from AI" },
        { status: 500 }
      );
    }

    // 4. Check if low_sample and add editor note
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

    // 5. Calculate word count and flesch
    const wc = wordCount(finalDraftMd);
    const flesch = fleschReadingEase(finalDraftMd);

    // 6. Update draft
    const { data: updatedDraft, error: updateError } = await updateDraft(
      draft.slug,
      {
        draft_md: finalDraftMd,
        word_count: wc,
        flesch,
        status: "ready_for_gpt5",
      }
    );

    if (updateError || !updatedDraft) {
      await sendAIDraftLogToDiscord(topic, wc, flesch, `ERROR: ${updateError?.message}`);
      return NextResponse.json(
        {
          ok: false,
          error: "Failed to update draft",
          details: updateError,
        },
        { status: 500 }
      );
    }

    // 7. Calculate cost
    const cost = result.usage
      ? estimateCostFromUsage(result.usage)
      : undefined;
    const tokens = result.usage?.total_tokens;

    // 8. Log to Discord
    await sendAIDraftLogToDiscord(
      topic,
      wc,
      flesch,
      "READY FOR GPT-5 EXPANSION",
      cost,
      tokens
    );

    const durationMs = Date.now() - startedAt;

    return NextResponse.json({
      ok: true,
      topic,
      slug: draft.slug,
      wordCount: wc,
      flesch,
      draft: updatedDraft,
      cost,
      tokens,
      durationMs,
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error("[ai-draft] Error:", error);

    await sendAIDraftLogToDiscord(topic, 0, 0, `ERROR: ${error.message}`);

    return NextResponse.json(
      {
        ok: false,
        error: error.message || "Unknown error",
        durationMs,
      },
      { status: 500 }
    );
  }
}

