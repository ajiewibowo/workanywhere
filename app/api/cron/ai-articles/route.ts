import { NextResponse } from "next/server";
import { isAuthorized } from "@/app/api/cron/_helpers";
import { createClient } from "@supabase/supabase-js";
// ✅ Fixed: removed unused getTopicJobsWithFallback import (no longer needed for v1 autopublish)
import { getMostFrequentTopicLast7Days, getRecentJobsByTopic, getRecentJobsLoosely, JobRow } from "@/lib/repos/jobsRepo";
import { getRecentArticles } from "@/lib/repos/articlesRepo";
import { generateArticle } from "@/lib/ai/generateArticle";
import { qualityGate } from "@/lib/content/qualityGate";
import { stripBannedPhrases } from "@/lib/content/textQuality";
import { slugifyTitle } from "@/lib/slug";
import { logCronToDiscord } from "@/lib/discord-logger";
import { estimateCost } from "@/lib/ai/cost";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const runtime = "nodejs";

/**
 * AI Articles Cron Endpoint
 * 
 * Flow:
 * 1. Get topic from jobs table (most frequent in last 7 days) or query param
 * 2. Generate article using generateArticle()
 * 3. Run qualityGate (wordCount >= 1000, 55 <= flesch <= 75, similarity < 0.6)
 * 4. If fails → auto-revise once
 * 5. If still fails → save with status "failed"
 * 6. If passes → save with status "published"
 * 7. Update sitemap-blog.xml if published
 * 8. Log to Discord with metrics
 */
export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();
  const { searchParams } = new URL(req.url);
  const topicParam = searchParams.get("topic");
  const dry = searchParams.get("dry") === "1";
  const debug = searchParams.get("debug") === "1";

  await logCronToDiscord({ route: "/api/cron/ai-articles", status: "START" });

  try {
    // 1. Get topic
    let topic = topicParam;
    if (!topic) {
      topic = await getMostFrequentTopicLast7Days();
      if (!topic) {
        await logCronToDiscord({
          route: "/api/cron/ai-articles",
          status: "NOOP",
          meta: { reason: "No topic found in last 7 days" },
        });
        return NextResponse.json({ ok: false, error: "No topic found" }, { status: 404 });
      }
    }

    // 2. Get jobs for topic (using available functions)
    const { data: primaryJobs } = await getRecentJobsByTopic(topic, 14);
    let jobs: JobRow[] = primaryJobs || [];

    // Fallback if not enough jobs
    if (jobs.length < 8) {
      const looseJobs = await getRecentJobsLoosely(topic, 50);
      const byId = new Map<string, JobRow>();
      [...jobs, ...looseJobs].forEach((j) => byId.set(j.id, j));
      jobs = Array.from(byId.values()).slice(0, 14);
    }

    if (!jobs?.length) {
      await logCronToDiscord({
        route: "/api/cron/ai-articles",
        status: "ERROR",
        errorMessage: `No jobs found for topic: ${topic}`,
      });
      return NextResponse.json({ error: `No jobs found for topic: ${topic}` }, { status: 404 });
    }

    const jobsSample = jobs.map((j) => ({
      id: j.id,
      company: j.company || "Unknown",
      role: j.title,
      url: j.apply_url || "",
      skills: Array.isArray(j.skills) ? (j.skills as string[]) : [],
    }));

    // 3. Generate article
    const genResult = await generateArticle({ topic, jobsSample });
    if (!genResult.ok || !genResult.markdown) {
      await logCronToDiscord({
        route: "/api/cron/ai-articles",
        status: "ERROR",
        errorMessage: `Generation failed: ${genResult.reason}`,
        meta: { topic },
      });
      return NextResponse.json(
        { error: "Failed to generate article", reason: genResult.reason },
        { status: 502 }
      );
    }

    // 4. Quality Gate (minWordCount: 1200, flesch: 55-70)
    const recentArticles = await getRecentArticles(5);
    const recentArticlesList = recentArticles.data || [];
    
    const cleanedMarkdown = stripBannedPhrases(genResult.markdown);
    const qcResult = await qualityGate(cleanedMarkdown, recentArticlesList.map(a => ({ content_md: a.content_md })), {
      minWordCount: 1200,
      maxWordCount: 2000,
      minFlesch: 55,
      maxFlesch: 70,
      maxSimilarity: 0.6,
    });

    // 5. Calculate total usage and cost
    const genUsage = genResult.usageTotals || { inTokens: 0, outTokens: 0, totalTokens: 0 };
    const qcUsage = qcResult.usageTotals || { inTokens: 0, outTokens: 0, totalTokens: 0 };
    
    const inTokens = genUsage.inTokens + qcUsage.inTokens;
    const outTokens = genUsage.outTokens + qcUsage.outTokens;
    const totalTokens = inTokens + outTokens;
    const costUsd = estimateCost({ inTokens, outTokens });

    // 6. Determine status
    const status = qcResult.passed ? "published" : "failed";
    const published = qcResult.passed;

    // 7. Prepare article data
    const slug = slugifyTitle(genResult.title!, topic);
    const articleData = {
      slug,
      title: genResult.title!,
      excerpt: genResult.excerpt!,
      content_md: qcResult.markdown,
      topic,
      word_count: qcResult.wordCount,
      flesch: qcResult.flesch,
      prompt_tokens: inTokens,
      completion_tokens: outTokens,
      total_tokens: totalTokens,
      cost_usd: costUsd,
      published: false,
      created_at: new Date().toISOString(),
    };

    // 8. Dry-run mode: return JSON without inserting
    if (dry || debug) {
      const durationSec = ((Date.now() - startedAt) / 1000).toFixed(1);
      await logCronToDiscord({
        route: "/api/cron/ai-articles",
        status: "DONE",
        meta: {
          message: [
            `Topic: **${topic}**`,
            `Status: DRY-RUN (no insert)`,
            `WordCount: ${qcResult.wordCount}`,
            `Flesch: ${qcResult.flesch.toFixed(1)}`,
            `Cost: $${costUsd.toFixed(5)} | Tokens: ${totalTokens} (in:${inTokens}/out:${outTokens})`,
            `Slug: ${slug}`,
          ].join("\n"),
        },
      });
      return NextResponse.json({
        ok: true,
        dry: true,
        topic,
        status,
        metrics: {
          wordCount: qcResult.wordCount,
          flesch: qcResult.flesch,
          similarity: qcResult.similarity,
        },
        tokens: {
          in: inTokens,
          out: outTokens,
          total: totalTokens,
        },
        cost_usd: costUsd,
        article: articleData,
      });
    }

    // 9. Insert to database (non-dry mode)
    const { data, error } = await supabase
      .from("articles")
      .insert([articleData])
      .select()
      .single();

    if (error) {
      console.error("[AI-ARTICLES] ❌ Insert failed:", error);
      await logCronToDiscord({
        route: "/api/cron/ai-articles",
        status: "ERROR",
        errorMessage: `Error inserting article: ${error.message}`,
        meta: { topic },
      });
      return NextResponse.json(
        { error: "Failed to save article", details: error },
        { status: 500 }
      );
    }

    console.log("[AI-ARTICLES] ✅ Inserted article:", data.slug);

    // 10. Update sitemap if published (sitemap regenerates on request, so we just ping it)
    if (published) {
      try {
        const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.workanywhere.pro";
        await fetch(`${siteUrl}/sitemap-blog`, { cache: "no-store" }).catch(() => {
          // Ignore errors, sitemap will regenerate on next request
        });
      } catch (err) {
        console.warn("[ai-articles] Failed to ping sitemap:", err);
      }
    }

    // 11. Log to Discord with metrics
    const durationSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    await logCronToDiscord({
      route: "/api/cron/ai-articles",
      status: "DONE",
      meta: {
        message: [
          `Topic: **${topic}**`,
          `Status: DONE ✅`,
          `WordCount: ${qcResult.wordCount}`,
          `Flesch: ${qcResult.flesch.toFixed(1)}`,
          `Cost: $${costUsd.toFixed(5)} | Tokens: ${totalTokens} (in:${inTokens}/out:${outTokens})`,
          `Slug: ${slug}`,
        ].join("\n"),
      },
    });

    // 9. Plausible event tracking
    if (published && process.env.PLAUSIBLE_API_KEY) {
      try {
        await fetch("https://plausible.io/api/event", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${process.env.PLAUSIBLE_API_KEY}`,
          },
          body: JSON.stringify({
            name: "ai_article_published",
            url: `https://www.workanywhere.pro/blog/${slug}`,
            domain: "workanywhere.pro",
            props: {
              topic,
              wordCount: qcResult.wordCount,
              flesch: qcResult.flesch,
            },
          }),
        }).catch((err) => console.error("[ai-articles] Plausible event failed:", err));
      } catch (err) {
        // Ignore Plausible errors
      }
    }

    return NextResponse.json({
      ok: true,
      status,
      topic,
      slug,
      metrics: {
        wordCount: qcResult.wordCount,
        flesch: qcResult.flesch,
        similarity: qcResult.similarity,
      },
      tokens: {
        in: inTokens,
        out: outTokens,
        total: totalTokens,
      },
      cost_usd: costUsd,
      durationSec,
    });
  } catch (error: any) {
    const durationSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    await logCronToDiscord({
      route: "/api/cron/ai-articles",
      status: "ERROR",
      errorMessage: error?.message || "Unknown error",
      meta: { durationSec },
    });
    return NextResponse.json(
      { error: "Internal server error", message: error?.message },
      { status: 500 }
    );
  }
}
