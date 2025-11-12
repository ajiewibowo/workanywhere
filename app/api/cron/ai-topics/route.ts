import { NextResponse } from "next/server";
import { isAuthorized } from "../_helpers";
import { createClient } from "@supabase/supabase-js";
import { getTopicsWithoutDrafts } from "@/lib/repos/articleDraftsRepo";
import { postDiscord } from "@/lib/discord";

export const runtime = "nodejs";

async function sendAITopicsLogToDiscord(
  count: number,
  topics: string[],
  status: string
) {
  const webhookUrl =
    process.env.DISCORD_WEBHOOK_AI_ARTICLES ||
    process.env.DISCORD_CRON_WEBHOOK_URL ||
    process.env.DISCORD_WEBHOOK_URL;

  if (!webhookUrl) {
    console.warn("[ai-topics] Discord webhook not set, skipping log");
    return;
  }

  const message = [
    "🧩 AI Topics",
    `Count: ${count}`,
    `Topics: ${topics.join(", ")}`,
    `Status: ${status}`,
  ].join("\n");

  await postDiscord(webhookUrl, message);
}

async function getTopTopicsFromJobs(limit = 20): Promise<string[]> {
  const supabase = createClient(
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );

  // Get jobs from last 7 days
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("title, skills")
    .gte("created_at", sevenDaysAgo.toISOString())
    .limit(1000);

  if (error || !jobs || jobs.length === 0) {
    console.warn("[ai-topics] No jobs found or error:", error);
    return [];
  }

  // Common tech keywords to look for
  const commonTopics = [
    "react",
    "vue",
    "angular",
    "node",
    "python",
    "java",
    "javascript",
    "typescript",
    "salesforce",
    "aws",
    "azure",
    "gcp",
    "docker",
    "kubernetes",
    "terraform",
    "devops",
    "frontend",
    "backend",
    "fullstack",
    "mobile",
    "ios",
    "android",
    "flutter",
    "react native",
    "data",
    "analytics",
    "ml",
    "ai",
    "machine learning",
    "design",
    "ui",
    "ux",
    "ui/ux",
    "product",
    "marketing",
    "sales",
    "customer",
    "support",
    "qa",
    "testing",
    "security",
    "cloud",
    "golang",
    "go",
    "rust",
    "php",
    "ruby",
    "swift",
    "kotlin",
  ];

  // Count occurrences
  const topicCounts = new Map<string, number>();

  for (const job of jobs) {
    const title = (job.title || "").toLowerCase();
    const skills = (job.skills || []) as string[];

    // Check title
    for (const topic of commonTopics) {
      const topicLower = topic.toLowerCase();
      if (title.includes(topicLower)) {
        topicCounts.set(topicLower, (topicCounts.get(topicLower) || 0) + 1);
      }
    }

    // Check skills array
    for (const skill of skills) {
      const skillLower = String(skill).toLowerCase();
      for (const topic of commonTopics) {
        const topicLower = topic.toLowerCase();
        if (skillLower.includes(topicLower) || topicLower === skillLower) {
          topicCounts.set(topicLower, (topicCounts.get(topicLower) || 0) + 1);
        }
      }
    }
  }

  // Sort by count and get top topics
  const sortedTopics = Array.from(topicCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([topic]) => topic);

  return sortedTopics;
}

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();

  try {
    // 1. Get top topics from jobs
    const allTopics = await getTopTopicsFromJobs(20);

    if (allTopics.length === 0) {
      await sendAITopicsLogToDiscord(0, [], "NO TOPICS FOUND");
      return NextResponse.json({
        ok: true,
        topics: [],
        message: "No topics found",
      });
    }

    // 2. Filter topics that don't have drafts yet
    const newTopics = await getTopicsWithoutDrafts(allTopics);

    // 3. Log to Discord
    await sendAITopicsLogToDiscord(
      newTopics.length,
      newTopics,
      newTopics.length > 0 ? "READY FOR OUTLINE" : "ALL TOPICS HAVE DRAFTS"
    );

    const durationMs = Date.now() - startedAt;

    return NextResponse.json({
      ok: true,
      topics: newTopics,
      totalFound: allTopics.length,
      newTopics: newTopics.length,
      durationMs,
    });
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error("[ai-topics] Error:", error);

    await sendAITopicsLogToDiscord(0, [], `ERROR: ${error.message}`);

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

