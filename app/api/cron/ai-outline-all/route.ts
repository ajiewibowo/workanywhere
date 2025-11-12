import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";
import { getTopicJobsForOutline } from "@/lib/repos/jobsRepo";
import { insertDraft, getDraftByTopic, getTopicsWithoutDrafts } from "@/lib/repos/articleDraftsRepo";
import { withUsage, extractText } from "@/lib/ai/withUsage";
import OpenAI from "openai";
import { estimateCostFromUsage } from "@/lib/ai/cost";
import { postDiscord } from "@/lib/discord";
import { createClient } from "@supabase/supabase-js";

export const runtime = "nodejs";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! });

const model =
  process.env.AI_ENGINE_OUTLINE || process.env.AI_ENGINE_TOPICS || "gpt-4o-mini";

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function generateSlug(topic: string): string {
  return topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function generateOutlineForTopic(topic: string): Promise<{
  ok: boolean;
  slug?: string;
  outline?: any;
  error?: string;
  cost?: number;
  tokens?: number;
}> {
  try {
    // 1. Check if draft already exists
    const existing = await getDraftByTopic(topic);
    if (existing.data) {
      return { ok: false, error: "Draft already exists" };
    }

    // 2. Get jobs with cascade fallback
    const { jobs, source, windowDays, keywords } = await getTopicJobsForOutline(topic, {
      strictDays: 14,
    });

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
      return {
        ok: false,
        error: result.reason || "Failed to generate outline",
      };
    }

    const raw = extractText(result.data);
    if (!raw) {
      return { ok: false, error: "Empty response from AI" };
    }

    let outlineJson: {
      title: string;
      sections: Array<{ h2: string; desc: string }>;
      takeaways?: string[];
    };
    try {
      outlineJson = JSON.parse(raw);
    } catch (e) {
      return { ok: false, error: "Invalid JSON response" };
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

    // 7. Save to article_drafts
    const { data: draft, error: insertError } = await insertDraft({
      slug,
      topic,
      outline: JSON.stringify(outlineJson),
      status: "draft",
      note,
    });

    if (insertError || !draft) {
      return {
        ok: false,
        error: `Failed to save draft: ${insertError?.message}`,
      };
    }

    const cost = result.usage ? estimateCostFromUsage(result.usage) : undefined;
    const tokens = result.usage?.total_tokens;

    return {
      ok: true,
      slug,
      outline: outlineJson,
      cost,
      tokens,
    };
  } catch (error: any) {
    return {
      ok: false,
      error: error.message || "Unknown error",
    };
  }
}

async function getTopicsFromAiTopicsOrJobs(limit: number, source: string, days: number): Promise<string[]> {
  // Try ai_topics table first
  const { data: aiTopics } = await supabase
    .from("ai_topics")
    .select("topic")
    .order("created_at", { ascending: false })
    .limit(limit * 2);

  if (aiTopics && aiTopics.length > 0) {
    return aiTopics.map((t: any) => t.topic).filter(Boolean);
  }

  // Fallback: get distinct topics from jobs
  const since = new Date(Date.now() - days * 86400 * 1000).toISOString();
  const { data: jobs } = await supabase
    .from("jobs")
    .select("title, skills")
    .gte("posted_at", since)
    .limit(1000);

  if (!jobs || jobs.length === 0) {
    return [];
  }

  // Extract topics from job titles and skills
  const topicSet = new Set<string>();
  for (const job of jobs) {
    const title = (job.title || "").toLowerCase();
    const skills = Array.isArray(job.skills) ? job.skills : [];
    
    // Common tech keywords
    const keywords = ["react", "vue", "angular", "node", "python", "java", "javascript", "typescript", "aws", "azure", "gcp", "docker", "kubernetes"];
    for (const kw of keywords) {
      if (title.includes(kw) || skills.some((s: string) => s.toLowerCase().includes(kw))) {
        topicSet.add(kw);
      }
    }
  }

  return Array.from(topicSet).slice(0, limit);
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(req.url);
  const limit = parseInt(url.searchParams.get("limit") || "10", 10);
  const source = url.searchParams.get("source") || "strict-14d";
  const days = parseInt(url.searchParams.get("days") || "14", 10);

  const startedAt = Date.now();

  try {
    // 1. Get topics
    const allTopics = await getTopicsFromAiTopicsOrJobs(limit, source, days);

    if (allTopics.length === 0) {
      return NextResponse.json({
        ok: true,
        created: 0,
        items: [],
        skipped: [],
        message: "No topics found",
      });
    }

    // 2. Filter topics that don't have drafts yet
    const newTopics = await getTopicsWithoutDrafts(allTopics);

    if (newTopics.length === 0) {
      const webhookUrl =
        process.env.DISCORD_WEBHOOK_AI_ARTICLES ||
        process.env.DISCORD_CRON_WEBHOOK_URL ||
        process.env.DISCORD_WEBHOOK_URL;
      await postDiscord(
        webhookUrl,
        `🧠 AI Outline (Batch)\nCreated: 0 | Skipped: ${allTopics.length} (all topics already have drafts)`
      );

      return NextResponse.json({
        ok: true,
        created: 0,
        items: [],
        skipped: allTopics,
        message: "All topics already have drafts",
      });
    }

    // 3. Generate outlines for new topics
    const items: Array<{ topic: string; slug: string }> = [];
    const skipped: string[] = [];
    let totalCost = 0;
    let totalTokens = 0;

    for (const topic of newTopics.slice(0, limit)) {
      const result = await generateOutlineForTopic(topic);

      if (result.ok && result.slug) {
        items.push({ topic, slug: result.slug });
        totalCost += result.cost || 0;
        totalTokens += result.tokens || 0;
      } else {
        skipped.push(topic);
      }
    }

    // 4. Log to Discord
    const webhookUrl =
      process.env.DISCORD_WEBHOOK_AI_ARTICLES ||
      process.env.DISCORD_CRON_WEBHOOK_URL ||
      process.env.DISCORD_WEBHOOK_URL;
    const message = [
      "🧠 AI Outline (Batch)",
      `Created: ${items.length} | Skipped: ${skipped.length}`,
      `Cost: $${totalCost.toFixed(5)} | Tokens: ${totalTokens}`,
      items.length > 0
        ? `Topics: ${items.map((i) => i.topic).slice(0, 10).join(", ")}${items.length > 10 ? ` (+${items.length - 10} more)` : ""}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
    await postDiscord(webhookUrl, message);

    const durationMs = Date.now() - startedAt;

    return NextResponse.json({
      ok: true,
      created: items.length,
      items,
      skipped,
      totals: {
        cost_usd: totalCost,
        tokens: totalTokens,
      },
      durationMs,
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error("[ai-outline-all] Error:", error);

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

