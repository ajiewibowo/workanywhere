// Usage:
// 1) Ensure env: OPENAI_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npx tsx scripts/enrich-jobs.ts
//    or via package.json: "enrich:jobs": "tsx scripts/enrich-jobs.ts"
//
// Optimized for daily cron execution with cost optimization:
// - Uses gpt-4o-mini (~80% cost reduction)
// - Only enriches jobs with missing or short job_summary/job_perks
// - Maximum 10 enrichments per run
// - Idempotent: safe to run multiple times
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

export async function runEnrichJobs(): Promise<void> {
  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (!openaiKey) {
    throw new Error('Missing required environment variable: OPENAI_API_KEY');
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
  console.log("⏳ Model: gpt-4o-mini | Batch size: 10 | Mode: daily-lowcost\n");

  // Fetch jobs that need enrichment
  // Include all jobs (ATS and aggregator) that are missing summary, perks, or skills
  // Treat empty strings as unenriched
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, title, company, location, description, description_html, job_summary, job_perks, skills, source, created_at")
    .or("job_summary.is.null,job_summary.eq.\"\",job_perks.is.null,job_perks.eq.\"\",skills.is.null")
    .order("created_at", { ascending: true })
    .limit(100); // Fetch max 100 for filtering

  if (error) {
    console.error("❌ Error fetching jobs:", error.message);
    throw new Error(`Error fetching jobs: ${error.message}`);
  }

  if (!jobs || jobs.length === 0) {
    console.log("✅ No unenriched jobs found in the database. All done.");
    return;
  }

  console.log(`📊 Raw unenriched jobs fetched from DB: ${jobs.length}`);

  // Filter jobs that need enrichment:
  // - description or description_html is not null/empty
  // - AND (job_summary is null OR empty OR too short (< 180 chars))
  // - OR (job_perks is null OR empty OR too short (< 180 chars))
  // - OR (skills is null OR empty array)
  const jobsToEnrich = (jobs ?? [])
    .filter((job) => {
      // Build source text from description or description_html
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
    })
    .slice(0, 10); // Maximum 10 enrichments per run

  const skippedCount = jobs.length - jobsToEnrich.length;

  if (jobsToEnrich.length === 0) {
    console.log("✨ All fetched jobs already have sufficiently long summary/perks.");
    console.log(`💾 Skipped ${skippedCount} records in this batch (no extra enrichment needed).`);
    return;
  }

  console.log(`📊 Jobs to enrich in this run: ${jobsToEnrich.length}`);
  if (skippedCount > 0) {
    console.log(`💾 Skipped ${skippedCount} records in this batch (already decent length).`);
  }
  
  // Estimate cost
  console.log(`💰 Estimated cost this run ≈ $0.01–$0.03 (based on ${jobsToEnrich.length} enrichments)\n`);

  // Enrich each job
  let successCount = 0;
  let errorCount = 0;

  for (const job of jobsToEnrich) {
    try {
      console.log(
        `🔍 Enriching job: ${job.title} @ ${job.company ?? "Unknown"}`
      );

      // Build prompt
      // Use description_html if available, otherwise use description
      const sourceText = job.description?.trim() || stripHtml(job.description_html) || "";
      
      if (!sourceText || sourceText.length === 0) {
        console.warn(`  ⚠️  Skipping job (no description available): ${job.title}`);
        continue;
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
        const total = input + output;

        const priceIn = model.includes("mini") ? 0.00015 : 0.005;   // per 1K input
        const priceOut = model.includes("mini") ? 0.0006 : 0.015;   // per 1K output

        const cost = ((input * priceIn) + (output * priceOut)) / 1000;
        totalInput += input;
        totalOutput += output;
        totalCost += cost;
        enrichedCount++;

        console.log(`📊 Tokens → in: ${input}, out: ${output}, total: ${total}`);
        console.log(`💰 Est. cost: ~$${cost.toFixed(5)} USD`);
        console.log("─────────────────────────────");
      }

      // Parse response
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No content in OpenAI response");
      }

      const enriched: EnrichedJob = JSON.parse(content);

      // Clean and validate skills array
      let cleanedSkills: string[] = [];
      if (Array.isArray(enriched.skills)) {
        cleanedSkills = enriched.skills
          .map((s) => (typeof s === "string" ? s.trim() : ""))
          .filter((s) => s.length > 0)
          .filter((s, idx, arr) => arr.indexOf(s) === idx) // de-duplicate
          .slice(0, 10); // cap at 10 items
      }

      // Update job in Supabase
      const updatePayload: any = {
        job_summary: enriched.job_summary ?? job.job_summary,
        job_perks: enriched.job_perks ?? job.job_perks,
      };

      // Only include skills if we have a non-empty array
      if (cleanedSkills.length > 0) {
        updatePayload.skills = cleanedSkills;
      }

      const { error: updateError } = await supabase
        .from("jobs")
        .update(updatePayload)
        .eq("id", job.id);

      if (updateError) {
        throw updateError;
      }

      console.log(`✅ Updated job: ${job.id}\n`);
      successCount++;
    } catch (error) {
      console.error(
        `❌ Failed to update job: ${job.title}`,
        error instanceof Error ? error.message : error
      );
      console.error("");
      errorCount++;
      // Continue to next job instead of stopping
    }
  }

  console.log(`\n✨ Enrichment complete!`);
  console.log(`   ✅ Successfully enriched: ${successCount}`);
  console.log(`   ❌ Errors: ${errorCount}`);

  // Display summary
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
      console.error("⚠️  Failed to save usage summary to Supabase:", error instanceof Error ? error.message : error);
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

if (require.main === module) {
  runEnrichJobs().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

