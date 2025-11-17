// scripts/ai-articles.ts
// CLI script untuk generate AI articles
// Usage: tsx scripts/ai-articles.ts [--topic=<topic>] [--dry] [--debug]

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import { getMostFrequentTopicLast7Days, getRecentJobsByTopic, getRecentJobsLoosely, JobRow } from "@/lib/repos/jobsRepo";
import { getRecentArticles } from "@/lib/repos/articlesRepo";
import { generateArticle } from "@/lib/ai/generateArticle";
import { qualityGate } from "@/lib/content/qualityGate";
import { stripBannedPhrases } from "@/lib/content/textQuality";
import { slugifyTitle } from "@/lib/slug";
import { estimateCost } from "@/lib/ai/cost";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function parseArgs(): {
  topic: string | null;
  dry: boolean;
  debug: boolean;
} {
  const args = process.argv.slice(2);
  let topic: string | null = null;
  let dry = false;
  let debug = false;

  for (const arg of args) {
    if (arg.startsWith("--topic=")) {
      topic = arg.split("=")[1];
    } else if (arg === "--dry" || arg === "--dry-run") {
      dry = true;
    } else if (arg === "--debug") {
      debug = true;
    }
  }

  return { topic, dry, debug };
}

async function main() {
  const jobName = "ai-articles";
  const startedAt = Date.now();

  const { topic: topicParam, dry, debug } = parseArgs();

  console.log(`[${jobName}] Starting AI articles generation...`);
  if (topicParam) {
    console.log(`[${jobName}] Topic: ${topicParam}`);
  }
  if (dry) {
    console.log(`[${jobName}] Mode: DRY-RUN (no insert)`);
  }

  try {
    // 1. Get topic
    let topic = topicParam;
    if (!topic) {
      topic = await getMostFrequentTopicLast7Days();
      if (!topic) {
        console.log(`[${jobName}] ⚠️  No topic found in last 7 days`);

        await sendCronDiscordLog({
          job: jobName,
          status: "warning",
          stats: {
            duration: `${((Date.now() - startedAt) / 1000).toFixed(1)}s`,
          },
          note: "No topic found in last 7 days",
        });

        return;
      }
    }

    console.log(`[${jobName}] Using topic: ${topic}`);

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
      throw new Error(`No jobs found for topic: ${topic}`);
    }

    console.log(`[${jobName}] Found ${jobs.length} jobs for topic`);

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
      throw new Error(`Generation failed: ${genResult.reason}`);
    }

    console.log(`[${jobName}] Article generated: ${genResult.title}`);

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
      
      console.log(`\n[${jobName}] ──────────────────────────────────────`);
      console.log(`[${jobName}] ✅ Summary (DRY-RUN):`);
      console.log(`[${jobName}]   Topic: ${topic}`);
      console.log(`[${jobName}]   Status: ${status}`);
      console.log(`[${jobName}]   WordCount: ${qcResult.wordCount}`);
      console.log(`[${jobName}]   Flesch: ${qcResult.flesch.toFixed(1)}`);
      console.log(`[${jobName}]   Cost: $${costUsd.toFixed(5)} | Tokens: ${totalTokens}`);
      console.log(`[${jobName}]   Slug: ${slug}`);
      console.log(`[${jobName}]   Duration: ${durationSec}s`);
      console.log(`[${jobName}] ──────────────────────────────────────`);

      await sendCronDiscordLog({
        job: jobName,
        status: "success",
        stats: {
          duration: `${durationSec}s`,
          topic,
          status: "DRY-RUN",
          wordCount: qcResult.wordCount,
          flesch: qcResult.flesch.toFixed(1),
          cost: `$${costUsd.toFixed(5)}`,
          tokens: totalTokens,
          slug,
        },
      });

      return;
    }

    // 9. Insert to database (non-dry mode)
    const { data, error } = await supabase
      .from("articles")
      .insert([articleData])
      .select()
      .single();

    if (error) {
      throw new Error(`Error inserting article: ${error.message}`);
    }

    console.log(`[${jobName}] ✅ Inserted article: ${data.slug}`);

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

    // 11. Plausible event tracking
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

    const durationSec = ((Date.now() - startedAt) / 1000).toFixed(1);

    // Print summary
    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    console.log(`[${jobName}]   Topic: ${topic}`);
    console.log(`[${jobName}]   Status: ${status}`);
    console.log(`[${jobName}]   WordCount: ${qcResult.wordCount}`);
    console.log(`[${jobName}]   Flesch: ${qcResult.flesch.toFixed(1)}`);
    console.log(`[${jobName}]   Cost: $${costUsd.toFixed(5)} | Tokens: ${totalTokens}`);
    console.log(`[${jobName}]   Slug: ${slug}`);
    console.log(`[${jobName}]   Duration: ${durationSec}s`);
    console.log(`[${jobName}] ──────────────────────────────────────`);

    // Send Discord log using sendCronDiscordLog helper
    await sendCronDiscordLog({
      job: jobName,
      status: published ? "success" : "warning",
      stats: {
        duration: `${durationSec}s`,
        topic,
        status,
        wordCount: qcResult.wordCount,
        flesch: qcResult.flesch.toFixed(1),
        cost: `$${costUsd.toFixed(5)}`,
        tokens: totalTokens,
        slug,
      },
    });

    if (!published) {
      console.error(`[${jobName}] ⚠️  Article failed quality gate`);
      process.exit(1);
    }

    console.log(`[${jobName}] ✅ All steps completed successfully`);
  } catch (error: any) {
    const durationSec = ((Date.now() - startedAt) / 1000).toFixed(1);
    console.error(`[${jobName}] ❌ Error:`, error);

    // Send error to Discord
    await sendCronDiscordLog({
      job: jobName,
      status: "error",
      stats: {
        duration: `${durationSec}s`,
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[ai-articles] ❌ Unhandled error:", err);
  process.exit(1);
});

