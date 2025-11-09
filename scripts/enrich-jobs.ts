// Usage:
// 1) Ensure env: OPENAI_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npx tsx scripts/enrich-jobs.ts
//    or via package.json: "enrich:jobs": "tsx scripts/enrich-jobs.ts"
//
// Optimized for daily cron execution with cost optimization:
// - Uses gpt-4o-mini (~80% cost reduction)
// - Processes jobs in batches with configurable concurrency
// - Only enriches jobs with missing or short job_summary/job_perks
// - Idempotent: safe to run multiple times
//
// Environment Variables:
// - ENRICH_JOBS_BATCH_SIZE: Number of jobs to fetch per batch (default: 25)
// - ENRICH_JOBS_MAX_PER_RUN: Maximum jobs to process per run (default: 200)
// - ENRICH_JOBS_CONCURRENCY: Number of concurrent enrichments per batch (default: 3)
//
// ============================================================================
// DATABASE MIGRATION SQL - Run this in Supabase SQL editor once:
// ============================================================================
//
// -- Enable trigram extension (if not already enabled)
// create extension if not exists pg_trgm;
//
// -- Add skills column to jobs (array of text)
// alter table jobs
//   add column if not exists skills text[];
//
// -- Optional: index for skills search / filtering
// create index if not exists jobs_skills_gin_idx
//   on jobs using gin (skills);
//
// -- Trigram indexes to speed up text search on jobs
// create index if not exists jobs_title_trgm_idx
//   on jobs using gin (title gin_trgm_ops);
//
// create index if not exists jobs_company_trgm_idx
//   on jobs using gin (company gin_trgm_ops);
//
// create index if not exists jobs_location_trgm_idx
//   on jobs using gin (location gin_trgm_ops);
//
// ============================================================================

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { stripHtml } from "../lib/html";

// Configuration from environment variables
const BATCH_SIZE = parseInt(process.env.ENRICH_JOBS_BATCH_SIZE || "25", 10);
const MAX_JOBS_PER_RUN = parseInt(process.env.ENRICH_JOBS_MAX_PER_RUN || "200", 10);
const CONCURRENCY = parseInt(process.env.ENRICH_JOBS_CONCURRENCY || "3", 10);

// Global usage tracking
let totalInput = 0;
let totalOutput = 0;
let totalCost = 0;
let enrichedCount = 0;
const model = "gpt-4o-mini";

type Job = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  description: string | null;
  description_html: string | null;
  job_summary: string | null;
  job_perks: string | null;
  skills: string[] | null;
  source?: string;
  created_at?: string | null;
};

type EnrichedJob = {
  job_summary: string | null;
  job_perks: string | null;
  skills?: string[] | null;
};

/**
 * Concurrency limiter: processes items with a maximum concurrency limit
 */
async function processWithConcurrency<T, R>(
  items: T[],
  concurrency: number,
  processor: (item: T) => Promise<R>
): Promise<R[]> {
  const results: R[] = [];
  let index = 0;

  async function processNext(): Promise<void> {
    while (index < items.length) {
      const currentIndex = index++;
      const item = items[currentIndex];
      const result = await processor(item);
      results.push(result);
    }
  }

  // Start concurrent workers
  const workers = Array(Math.min(concurrency, items.length))
    .fill(null)
    .map(() => processNext());

  await Promise.all(workers);
  return results;
}

/**
 * Enriches a single job with AI
 */
async function enrichJobWithAI(
  job: Job,
  openai: OpenAI
): Promise<{ job: Job; enriched: EnrichedJob } | null> {
  // Build source text from description or description_html
  const sourceText = job.description?.trim() || stripHtml(job.description_html) || "";

  if (!sourceText || sourceText.length === 0) {
    return null;
  }

  const prompt = `You are helping enrich a database of remote jobs for a job board.

Given the following job posting:

- Title: ${job.title}
- Company: ${job.company ?? "Unknown"}
- Location: ${job.location ?? "Worldwide"}
- Full description:

${sourceText}

Infer and return three helpful fields for job seekers:

1) "job_summary":
   - 2–3 full sentences (roughly 200–400 characters).
   - Explain what this role does day to day, the level (junior/mid/senior if obvious), the type of team, and the kind of impact the hire will have.
   - Focus on responsibilities and scope, not generic company boilerplate.

2) "job_perks":
   - 2–4 full sentences (roughly 200–500 characters).
   - Summarize the most relevant benefits, remote work setup, time zone expectations, career growth, and culture aspects mentioned or implied in the description.
   - If some details are not explicitly stated, make reasonable assumptions based on typical remote/tech jobs, but keep it plausible.

3) "skills":
   - An array of 3–10 skills (strings).
   - Each skill should be short and human-readable (e.g., "TypeScript", "React", "PostgreSQL", "AWS").
   - Focus on hard skills (tech stack, tools, frameworks) primarily.
   - Include soft skills only when explicitly relevant to the role.
   - No duplicates, no long sentences, just concise skill names.

Return ONLY valid JSON with this exact shape:

{
  "job_summary": string | null,
  "job_perks": string | null,
  "skills": string[]
}`;

  // Call OpenAI API with gpt-4o-mini for cost optimization
  const response = await openai.chat.completions.create({
    model: model,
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
  });

  // Track usage and cost
  const usage = response.usage;
  if (usage) {
    const input = usage.prompt_tokens || 0;
    const output = usage.completion_tokens || 0;

    const priceIn = model.includes("mini") ? 0.00015 : 0.005; // per 1K input
    const priceOut = model.includes("mini") ? 0.0006 : 0.015; // per 1K output

    const cost = ((input * priceIn) + (output * priceOut)) / 1000;
    totalInput += input;
    totalOutput += output;
    totalCost += cost;
    enrichedCount++;
  }

  // Parse response
  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No content in OpenAI response");
  }

  const enriched: EnrichedJob = JSON.parse(content);

  return { job, enriched };
}

/**
 * Main function to run job enrichment in batches
 */
export async function runEnrichJobs(): Promise<void> {
  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  if (!openaiKey) {
    throw new Error("Missing required environment variable: OPENAI_API_KEY");
  }

  // Initialize Supabase client with service role key
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Initialize OpenAI client
  const openai = new OpenAI({
    apiKey: openaiKey,
  });

  // Log configuration
  console.log(
    `⏳ Model: ${model} | Batch size: ${BATCH_SIZE} | Max per run: ${MAX_JOBS_PER_RUN} | Concurrency: ${CONCURRENCY}\n`
  );

  // Initialize counters
  let processed = 0;
  let batchNumber = 0;
  let totalSuccess = 0;
  let totalErrors = 0;

  // Main loop: process batches until limit reached or no more jobs
  while (processed < MAX_JOBS_PER_RUN) {
    batchNumber++;
    const remaining = MAX_JOBS_PER_RUN - processed;
    const fetchLimit = Math.min(BATCH_SIZE, remaining);

    console.log(`\n📦 Batch ${batchNumber}: Fetching up to ${fetchLimit} unenriched jobs...`);

    // Fetch jobs that need enrichment
    // Include all jobs (ATS and aggregator) that are missing summary, perks, or skills
    // Treat empty strings as unenriched
    const { data: jobs, error } = await supabase
      .from("jobs")
      .select(
        "id, title, company, location, description, description_html, job_summary, job_perks, skills, source, created_at"
      )
      .or("job_summary.is.null,job_summary.eq.\"\",job_perks.is.null,job_perks.eq.\"\",skills.is.null")
      .order("created_at", { ascending: true })
      .limit(fetchLimit);

    if (error) {
      console.error("❌ Error fetching jobs:", error.message);
      throw new Error(`Error fetching jobs: ${error.message}`);
    }

    if (!jobs || jobs.length === 0) {
      console.log("✅ No more unenriched jobs found. All done.");
      break;
    }

    console.log(`📊 Found ${jobs.length} unenriched jobs in this batch`);

    // Filter jobs that need enrichment:
    // - description or description_html is not null/empty
    // - AND (job_summary is null OR empty OR too short (< 180 chars))
    // - OR (job_perks is null OR empty OR too short (< 180 chars))
    // - OR (skills is null OR empty array)
    const jobsToEnrich = jobs.filter((job) => {
      const sourceText = job.description?.trim() || stripHtml(job.description_html) || "";

      // Skip if no source text available
      if (!sourceText || sourceText.length === 0) return false;

      const summary = job.job_summary?.trim() ?? "";
      const perks = job.job_perks?.trim() ?? "";
      const skills = job.skills ?? [];
      const summaryTooShort = summary.length < 180;
      const perksTooShort = perks.length < 180;
      const skillsMissing = !skills || skills.length === 0;

      return summaryTooShort || perksTooShort || skillsMissing;
    });

    if (jobsToEnrich.length === 0) {
      console.log("✨ All fetched jobs already have sufficiently long summary/perks.");
      // If we got fewer jobs than requested, we've reached the end
      if (jobs.length < fetchLimit) {
        console.log("✅ Reached end of unenriched jobs queue.");
        break;
      }
      // Otherwise, continue to next batch
      continue;
    }

    console.log(`🔍 Enriching ${jobsToEnrich.length} jobs in batch ${batchNumber}...`);

    // Enrich jobs with concurrency control
    const enrichmentResults = await processWithConcurrency(
      jobsToEnrich,
      CONCURRENCY,
      async (job) => {
        try {
          console.log(`  🔍 Enriching: ${job.title} @ ${job.company ?? "Unknown"}`);
          const result = await enrichJobWithAI(job, openai);
          if (!result) {
            console.warn(`  ⚠️  Skipped (no description): ${job.title}`);
            return { success: false, job, error: "No description available" };
          }

          const { job: enrichedJob, enriched } = result;

          // Clean and validate skills array
          let cleanedSkills: string[] = [];
          if (Array.isArray(enriched.skills)) {
            cleanedSkills = enriched.skills
              .map((s) => (typeof s === "string" ? s.trim() : ""))
              .filter((s) => s.length > 0)
              .filter((s, idx, arr) => arr.indexOf(s) === idx) // de-duplicate
              .slice(0, 10); // cap at 10 items
          }

          // Prepare update payload
          const updatePayload: any = {
            job_summary: enriched.job_summary ?? enrichedJob.job_summary,
            job_perks: enriched.job_perks ?? enrichedJob.job_perks,
            enriched_at: new Date().toISOString(),
          };

          // Only include skills if we have a non-empty array
          if (cleanedSkills.length > 0) {
            updatePayload.skills = cleanedSkills;
          }

          // Update job in Supabase
          const { error: updateError } = await supabase
            .from("jobs")
            .update(updatePayload)
            .eq("id", enrichedJob.id);

          if (updateError) {
            throw updateError;
          }

          console.log(`  ✅ Updated: ${enrichedJob.id}`);
          return { success: true, job: enrichedJob };
        } catch (error) {
          const errorMessage = error instanceof Error ? error.message : String(error);
          console.error(`  ❌ Failed: ${job.title} - ${errorMessage}`);
          return { success: false, job, error: errorMessage };
        }
      }
    );

    // Count successes and errors
    const batchSuccess = enrichmentResults.filter((r) => r.success).length;
    const batchErrors = enrichmentResults.filter((r) => !r.success).length;
    totalSuccess += batchSuccess;
    totalErrors += batchErrors;
    processed += jobsToEnrich.length;

    console.log(
      `\n📊 Batch ${batchNumber} complete: ${batchSuccess} succeeded, ${batchErrors} failed`
    );
    console.log(`📈 Total processed: ${processed}/${MAX_JOBS_PER_RUN}`);

    // If we got fewer jobs than requested, we've reached the end
    if (jobs.length < fetchLimit) {
      console.log("✅ Reached end of unenriched jobs queue.");
      break;
    }

    // If we've hit the max, stop
    if (processed >= MAX_JOBS_PER_RUN) {
      console.log(`\n⏸️  Reached maximum jobs per run limit (${MAX_JOBS_PER_RUN})`);
      break;
    }
  }

  // Final summary
  console.log(`\n✨ Enrichment run complete!`);
  console.log(`   ✅ Successfully enriched: ${totalSuccess}`);
  console.log(`   ❌ Errors: ${totalErrors}`);
  console.log(`   📊 Total processed: ${processed}`);

  // Display cost summary
  if (enrichedCount > 0) {
    console.log("\n==============================================");
    console.log(`🏁 Total enriched: ${enrichedCount}`);
    console.log(`🏁 Input tokens: ${totalInput}`);
    console.log(`🏁 Output tokens: ${totalOutput}`);
    console.log(`💸 Total estimated cost: ~$${totalCost.toFixed(5)} USD`);
    console.log("==============================================");

    // Save summary to Supabase
    try {
      await supabase.from("openai_usage_logs").insert({
        model,
        total_input_tokens: totalInput,
        total_output_tokens: totalOutput,
        total_cost_usd: totalCost.toFixed(5),
        enriched_count: enrichedCount,
        script_name: "enrich-jobs",
      });
      console.log("🪣 Saved usage summary to Supabase ✅\n");
    } catch (error) {
      console.error(
        "⚠️  Failed to save usage summary to Supabase:",
        error instanceof Error ? error.message : error
      );
    }
  }

  // Ping Google sitemap (production only, once per run)
  if (process.env.NODE_ENV === "production") {
    try {
      const res = await fetch(
        "https://www.google.com/ping?sitemap=https://workanywhere.pro/sitemap.xml"
      );
      if (!res.ok) {
        console.error("Failed to ping Google sitemap:", res.status);
      } else {
        console.log("✅ Pinged Google sitemap after job sync");
      }
    } catch (err) {
      console.error("Error pinging Google sitemap:", err);
    }
  }
}

// CLI entrypoint
if (require.main === module) {
  runEnrichJobs()
    .then(() => {
      console.log("✅ enrich:jobs finished.");
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ enrich:jobs failed:", err);
      process.exit(1);
    });
}
