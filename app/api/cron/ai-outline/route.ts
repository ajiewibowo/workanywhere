import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";
import { getTopicJobsForOutline } from "@/lib/repos/jobsRepo";
import { insertDraft, getDraftByTopic } from "@/lib/repos/articleDraftsRepo";
import { withUsage, extractText } from "@/lib/ai/withUsage";
import OpenAI from "openai";
import { estimateCostFromUsage } from "@/lib/ai/cost";
import { postDiscord } from "@/lib/discord";

export const runtime = "nodejs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const model =
  process.env.AI_ENGINE_OUTLINE || process.env.AI_ENGINE_TOPICS || "gpt-4o-mini";

async function sendAIOutlineLogToDiscord(
  topic: string,
  jobsCount: number,
  source: string,
  windowDays: number,
  keywords: string[],
  sectionsCount: number,
  status: string,
  cost?: number,
  tokens?: number
) {
  const webhookUrl =
    process.env.DISCORD_WEBHOOK_AI_ARTICLES ||
    process.env.DISCORD_CRON_WEBHOOK_URL ||
    process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn("[ai-outline] Discord webhook not set, skipping log");
    return;
  }

  const costStr = cost !== undefined ? ` | Cost: $${cost.toFixed(5)}` : "";
  const tokensStr = tokens !== undefined ? ` | Tokens: ${tokens}` : "";
  const keywordsStr = keywords.length > 0 ? keywords.slice(0, 6).join(", ") : "-";

  const message = [
    "🧠 AI Outline",
    `Topic: ${topic}`,
    `Jobs: ${jobsCount} (source:${source}, ${windowDays}d)`,
    `Keywords: ${keywordsStr}`,
    `Sections: ${sectionsCount}`,
    `Status: ${status}${costStr}${tokensStr}`,
  ].join("\n");

  await postDiscord(webhookUrl, message);
}

function generateSlug(topic: string): string {
  return topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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
    // 1. Check if draft already exists
    const existing = await getDraftByTopic(topic);
    if (existing.data) {
      return NextResponse.json({
        ok: true,
        message: "Draft already exists for this topic",
        draft: existing.data,
      });
    }

    // 2. Get jobs with cascade fallback
    const { jobs, source, windowDays, keywords } = await getTopicJobsForOutline(topic);

    // 3. Build context from jobs
    const jobsSample = jobs.slice(0, 12);
    const jobContextLines = jobsSample.map((j) => {
      const company = j.company || "Unknown";
      const title = j.title || "N/A";
      const skills = (j.skills || []).slice(0, 3).join(", ") || "N/A";
      return `${company} — ${title} | ${skills}`;
    });

    const context = [
      `Topic: ${topic}`,
      keywords.length > 0 ? `Keywords: ${keywords.join(", ")}` : "",
      `Total jobs found: ${jobs.length} (from last ${windowDays} days)`,
      "",
      "Sample job postings:",
      jobContextLines.join("\n"),
    ]
      .filter(Boolean)
      .join("\n");

    // 4. Call GPT-4o-mini to generate outline
    const prompt = `Generate an outline (5-7 H2s) for an article about remote ${topic} jobs.

Context:
${context}

Each section should have a 1-2 sentence description.

Return JSON: {title, sections:[{h2,desc}], takeaways: string[]}

Include 3-5 key takeaways as an array.`;

    const result = await withUsage((client) =>
      client.chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content:
              "You are a helpful assistant that returns only valid JSON without any additional text or formatting.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      })
    );

    if (!result.ok || !result.data) {
      await sendAIOutlineLogToDiscord(topic, 0, "unknown", 0, [], 0, `ERROR: ${result.reason}`);
      return NextResponse.json(
        {
          ok: false,
          error: result.reason || "Failed to generate outline",
        },
        { status: 500 }
      );
    }

    const raw = extractText(result.data);
    if (!raw) {
      await sendAIOutlineLogToDiscord(topic, 0, "unknown", 0, [], 0, "ERROR: Empty response");
      return NextResponse.json(
        { ok: false, error: "Empty response from AI" },
        { status: 500 }
      );
    }

    let outlineJson: {
      title: string;
      sections: Array<{ h2: string; desc: string }>;
      takeaways?: string[];
    };
    try {
      outlineJson = JSON.parse(raw);
    } catch (e) {
      // Retry once if JSON parse fails
      console.warn("[ai-outline] JSON parse failed, retrying...");
      const retryResult = await withUsage((client) =>
        client.chat.completions.create({
          model,
          messages: [
            {
              role: "system",
              content:
                "You are a helpful assistant that returns only valid JSON without any additional text or formatting.",
            },
            {
              role: "user",
              content: prompt + "\n\nIMPORTANT: Return ONLY valid JSON, no markdown, no code blocks.",
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.7,
        })
      );

      if (!retryResult.ok || !retryResult.data) {
        await sendAIOutlineLogToDiscord(
          topic,
          jobs.length,
          source,
          windowDays,
          keywords,
          0,
          `ERROR: ${retryResult.reason || "Invalid JSON after retry"}`
        );
        return NextResponse.json(
          { ok: false, error: "Invalid JSON response after retry", raw },
          { status: 422 }
        );
      }

      const retryRaw = extractText(retryResult.data);
      try {
        outlineJson = JSON.parse(retryRaw);
      } catch (e2) {
        await sendAIOutlineLogToDiscord(
          topic,
          jobs.length,
          source,
          windowDays,
          keywords,
          0,
          "ERROR: Invalid JSON after retry"
        );
        return NextResponse.json(
          { ok: false, error: "Invalid JSON response", raw: retryRaw },
          { status: 422 }
        );
      }
    }

    // 5. Generate slug from title or topic
    const slug = outlineJson.title
      ? generateSlug(outlineJson.title)
      : generateSlug(topic);

    // 6. Build note with metadata
    const isLowSample = jobs.length < 5;
    const noteParts = [
      `source:${source}`,
      `window:${windowDays}`,
      `jobs:${jobs.length}`,
    ];
    if (isLowSample) {
      noteParts.push("low_sample");
    }
    const note = noteParts.join(";");

    // 7. Save to article_drafts (ALWAYS insert, even if low sample)
    const { data: draft, error: insertError } = await insertDraft({
      slug,
      topic,
      outline: JSON.stringify(outlineJson),
      status: "draft",
      note,
    });

    if (insertError || !draft) {
      await sendAIOutlineLogToDiscord(
        topic,
        jobs.length,
        source,
        windowDays,
        keywords,
        0,
        `ERROR: ${insertError?.message}`
      );
      return NextResponse.json(
        {
          ok: false,
          error: "Failed to save draft",
          details: insertError,
        },
        { status: 500 }
      );
    }

    // 8. Calculate cost
    const cost = result.usage
      ? estimateCostFromUsage(result.usage)
      : undefined;
    const tokens = result.usage?.total_tokens;

    // 9. Log to Discord
    await sendAIOutlineLogToDiscord(
      topic,
      jobs.length,
      source,
      windowDays,
      keywords,
      outlineJson.sections?.length || 0,
      "OUTLINE READY ✅",
      cost,
      tokens
    );

    const durationMs = Date.now() - startedAt;

    return NextResponse.json({
      ok: true,
      topic,
      slug,
      jobs: jobs.length,
      source,
      windowDays,
      outline: outlineJson,
      sectionsCount: outlineJson.sections?.length || 0,
      draft,
      cost,
      tokens,
      durationMs,
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error("[ai-outline] Error:", error);

    await sendAIOutlineLogToDiscord(
      topic || "unknown",
      0,
      "unknown",
      0,
      [],
      0,
      `ERROR: ${error.message}`
    );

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

