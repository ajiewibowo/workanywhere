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
import { estimateCost, compareProviderCosts, type TokenUsage } from "../lib/ai/cost";
import { 
  getDefaultProvider, 
  type AIProvider, 
  createClientFromEnv, 
  selectHybridProvider, 
  getAlternateProvider,
  getProviderApiKey,
  getHybridConfig 
} from "../lib/ai/provider";
import { getModelForUseCase } from "../lib/ai/config";

// Configuration from environment variables
const BATCH_SIZE = parseInt(process.env.ENRICH_JOBS_BATCH_SIZE || "25", 10);
let MAX_JOBS_PER_RUN = parseInt(process.env.ENRICH_JOBS_MAX_PER_RUN || "250", 10);
const CONCURRENCY = parseInt(process.env.ENRICH_JOBS_CONCURRENCY || "3", 10);
const DEFAULT_ENRICH_JOBS_LIMIT = 50;

// Fail-safe to prevent overload
if (MAX_JOBS_PER_RUN > 500) {
  console.warn("[enrich:jobs] WARNING: Batch size too large, auto-reducing to 500.");
  MAX_JOBS_PER_RUN = 500;
}

// Sources to include in enrichment (ATS + aggregators)
export const ENRICHMENT_SOURCES = [
  "remotive",
  "remoteok",
  "wwr",
  "ashby",
  "greenhouse",
  "jobicy",
];

// Global usage tracking
let totalInput = 0;
let totalOutput = 0;
let totalCost = 0;
let enrichedCount = 0;
const provider: AIProvider = getDefaultProvider();
const model = getModelForUseCase("enrichment");

// Hybrid provider tracking
interface ProviderMetrics {
  primary: { success: number; failed: number; cost: number };
  fallback: { success: number; failed: number; cost: number };
}
const providerMetrics: Record<AIProvider, ProviderMetrics> = {
  deepseek: { primary: { success: 0, failed: 0, cost: 0 }, fallback: { success: 0, failed: 0, cost: 0 } },
  openai: { primary: { success: 0, failed: 0, cost: 0 }, fallback: { success: 0, failed: 0, cost: 0 } },
};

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
 * Enriches a single job with AI using hybrid provider strategy with fallback
 */
async function enrichJobWithAI(
  job: Job,
  openai?: OpenAI // Optional for backward compatibility
): Promise<{ job: Job; enriched: EnrichedJob; cost?: { input: number; output: number; total: number; cost: number }; provider?: AIProvider; usedFallback?: boolean } | null> {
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

  const hybridConfig = getHybridConfig();
  let usedProvider: AIProvider;
  let usedFallback = false;
  let response: OpenAI.Chat.Completions.ChatCompletion;

  // Hybrid routing: try primary provider first, fallback to alternate if it fails
  if (hybridConfig.enabled) {
    const { provider: primaryProvider } = selectHybridProvider();
    const alternateProvider = getAlternateProvider(primaryProvider);
    
    try {
      // Try primary provider
      const primaryKey = getProviderApiKey(primaryProvider);
      if (!primaryKey) {
        throw new Error(`Missing API key for ${primaryProvider}`);
      }
      
      console.log(`🤖 [Job ${job.id}] Using ${primaryProvider.toUpperCase()} (primary)`);
      const primaryClient = createClientFromEnv(primaryProvider);
      const primaryModel = getModelForUseCase("enrichment", primaryProvider);
      
      response = await (primaryClient as any).chat.completions.create({
        model: primaryModel,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant that returns only valid JSON without any additional text or formatting.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });
      
      usedProvider = primaryProvider;
    } catch (primaryError: any) {
      // Fallback to alternate provider
      console.warn(`⚠️  [Job ${job.id}] ${primaryProvider.toUpperCase()} failed: ${primaryError?.message || 'Unknown error'}. Falling back to ${alternateProvider.toUpperCase()}`);
      
      const alternateKey = getProviderApiKey(alternateProvider);
      if (!alternateKey) {
        throw new Error(`Both providers failed. Primary (${primaryProvider}): ${primaryError?.message}. Fallback (${alternateProvider}): Missing API key`);
      }
      
      const alternateClient = createClientFromEnv(alternateProvider);
      const alternateModel = getModelForUseCase("enrichment", alternateProvider);
      
      response = await (alternateClient as any).chat.completions.create({
        model: alternateModel,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant that returns only valid JSON without any additional text or formatting.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.7,
      });
      
      usedProvider = alternateProvider;
      usedFallback = true;
    }
  } else {
    // Non-hybrid mode: use default provider
    usedProvider = getDefaultProvider();
    const client = openai || createClientFromEnv(usedProvider);
    const usedModel = getModelForUseCase("enrichment", usedProvider);
    
    response = await (client as any).chat.completions.create({
      model: usedModel,
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that returns only valid JSON without any additional text or formatting.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      response_format: { type: "json_object" },
      temperature: 0.7,
    });
  }

  // Track usage and cost
  const usage = response.usage;
  let costData: { input: number; output: number; total: number; cost: number } | undefined;
  
  if (usage) {
    const input = usage.prompt_tokens || 0;
    const output = usage.completion_tokens || 0;
    const total = usage.total_tokens || input + output;

    const cost = estimateCost({ inTokens: input, outTokens: output, provider: usedProvider });
    totalInput += input;
    totalOutput += output;
    totalCost += cost;
    enrichedCount++;

    costData = { input, output, total, cost };

    // Track provider metrics
    if (usedFallback) {
      providerMetrics[usedProvider].fallback.success++;
      providerMetrics[usedProvider].fallback.cost += cost;
    } else {
      providerMetrics[usedProvider].primary.success++;
      providerMetrics[usedProvider].primary.cost += cost;
    }

    // Log cost per job
    const fallbackLabel = usedFallback ? " (fallback)" : "";
    console.log(`💰 Job ${job.id}: ${input} in + ${output} out = $${cost.toFixed(6)} (${usedProvider.toUpperCase()}${fallbackLabel})`);
  }

  // Parse response
  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No content in AI response");
  }

  const enriched: EnrichedJob = JSON.parse(content);

  return { job, enriched, cost: costData, provider: usedProvider, usedFallback };
}

/**
 * Summary object returned by runEnrichJobs
 */
export interface EnrichJobsSummary {
  totalProcessed: number;
  totalSuccess: number;
  totalFailed: number;
  bySource: Record<string, number>;
  durationMs: number;
}

/**
 * Options for running a single batch of job enrichment
 */
export interface EnrichJobsBatchOptions {
  limit?: number;           // jobs per batch
  sources?: string[];       // optional override, default ENRICHMENT_SOURCES
}

/**
 * Result from running a single batch
 */
export interface EnrichJobsBatchResult {
  processed: number;
  success: number;
  failed: number;
  bySource: Record<string, number>;
  durationMs: number;
  hadJobs: boolean;         // true kalau ada jobs yg di-fetch
}

/**
 * Options for running multi-batch loop
 */
export interface EnrichJobsLoopOptions {
  batchSize?: number;          // default: 50 atau 100
  source?: string[];           // optional override (CLI uses this)
  sources?: string[];          // optional override (backward compatible)
  maxBatches?: number;         // safety guard, default 100 misalnya
  budgetMs?: number;           // time limit total; default 240_000 (4 menit) utk Vercel
  logPrefix?: string;         // optional prefix for logging
}

/**
 * Result from running multi-batch loop
 */
export interface EnrichJobsLoopResult {
  totalProcessed: number;
  totalSuccess: number;
  totalFailed: number;
  bySource: Record<string, number>;
  batches: number;
  durationMs: number;
  doneAll: boolean;            // true kalau sudah tidak ada unenriched jobs
  hitTimeBudget: boolean;      // true kalau berhenti karena budgetMs
}

/**
 * Run a single batch of job enrichment
 */
export async function runEnrichJobsBatch(
  options: EnrichJobsBatchOptions = {}
): Promise<EnrichJobsBatchResult> {
  const startTime = Date.now();
  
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

  const fetchLimit = options.limit ?? DEFAULT_ENRICH_JOBS_LIMIT;
  const sources = options.sources ?? ENRICHMENT_SOURCES;

  // Fetch jobs that need enrichment
  // ✅ PROTECTION: Only fetch jobs with valid description (not null and length > 30)
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select(`
      id,
      title,
      company,
      company_id,
      company_logo,
      location,
      remote_type,
      employment_type,
      salary,
      description,
      description_html,
      job_summary,
      job_perks,
      skills,
      source,
      created_at,
      enriched_at
    `)
    .in("source", sources)
    .not("description", "is", null)
    .or('job_summary.is.null,job_summary.eq."",job_perks.is.null,job_perks.eq."",skills.is.null,enriched_at.is.null')
    .order("created_at", { ascending: true })
    .limit(fetchLimit);

  if (error) {
    throw new Error(`Error fetching jobs: ${error.message}`);
  }

  if (!jobs || jobs.length === 0) {
    const durationMs = Date.now() - startTime;
    return {
      processed: 0,
      success: 0,
      failed: 0,
      bySource: {},
      durationMs,
      hadJobs: false,
    };
  }

  // Filter jobs that need enrichment
  // Note: We use the same thresholds as in the per-job loop for consistency
  const jobsToEnrich = jobs.filter((job) => {
    const sourceText = job.description?.trim() || stripHtml(job.description_html) || "";

    // Skip if no source text available (can't enrich without description)
    if (!sourceText || sourceText.length === 0) return false;

    // Check if enrichment fields are missing or empty (same thresholds as per-job check)
    const needsSummary = !job.job_summary || job.job_summary.trim().length < 40;
    const needsPerks = !job.job_perks || job.job_perks.trim().length < 20;
    const needsSkills = !job.skills || !Array.isArray(job.skills) || job.skills.length === 0;
    const needsEnrichment = needsSummary || needsPerks || needsSkills || !job.enriched_at;

    return needsEnrichment;
  });

  if (jobsToEnrich.length === 0) {
    const durationMs = Date.now() - startTime;
    return {
      processed: 0,
      success: 0,
      failed: 0,
      bySource: {},
      durationMs,
      hadJobs: true, // We had jobs but they didn't need enrichment
    };
  }

  // Initialize counters
  let processed = 0;
  let success = 0;
  let failed = 0;
  const bySource: Record<string, number> = {};

  const isDev = process.env.NODE_ENV !== "production";

  // Enrich jobs with concurrency control
  const enrichmentResults = await processWithConcurrency(
    jobsToEnrich,
    CONCURRENCY,
    async (job) => {
      // Determine what this job needs
      const needsSummary = !job.job_summary || job.job_summary.trim().length < 40;
      const needsPerks = !job.job_perks || job.job_perks.trim().length < 20;
      const needsSkills = !job.skills || !Array.isArray(job.skills) || job.skills.length === 0;

      // If job doesn't need anything, skip it (don't count as success or failed)
      if (!needsSummary && !needsPerks && !needsSkills) {
        return { success: false, job, error: "No enrichment needed", skip: true };
      }

      try {
        if (isDev) {
          console.log("[enrich-jobs] Enriching job", job.id, {
            source: job.source,
            needsSummary,
            needsPerks,
            needsSkills,
          });
        }

        // Call AI enrichment helper
        const result = await enrichJobWithAI(job, openai);
        if (!result) {
          return { success: false, job, error: "No description available" };
        }

        const { job: enrichedJob, enriched, cost: costData } = result;

        // Build update payload only for fields that need enrichment AND have values
        const updatePayload: any = {};

        if (needsSummary && enriched.job_summary && enriched.job_summary.trim().length >= 40) {
          updatePayload.job_summary = enriched.job_summary.trim();
        }

        if (needsPerks && enriched.job_perks && enriched.job_perks.trim().length >= 20) {
          updatePayload.job_perks = enriched.job_perks.trim();
        }

        if (needsSkills && enriched.skills && Array.isArray(enriched.skills)) {
          const cleanedSkills = enriched.skills
            .map((s) => (typeof s === "string" ? s.trim() : ""))
            .filter((s) => s.length > 0)
            .filter((s, idx, arr) => arr.indexOf(s) === idx) // de-duplicate
            .slice(0, 10); // cap at 10 items

          if (cleanedSkills.length > 0) {
            updatePayload.skills = cleanedSkills;
          }
        }

        // If nothing to update, don't proceed
        if (Object.keys(updatePayload).length === 0) {
          return { success: false, job, error: "No valid enrichment data generated" };
        }

        // Always set enriched_at when we're actually writing enrichment
        updatePayload.enriched_at = new Date().toISOString();

        // Update job in Supabase
        const { error: updateError } = await supabase
          .from("jobs")
          .update(updatePayload)
          .eq("id", enrichedJob.id);

        if (updateError) {
          return { success: false, job, error: updateError.message };
        }

        // Save cost data to database
        if (costData) {
          try {
            await supabase.from("ai_usage_costs").insert({
              provider: result.provider || provider,
              model,
              input_tokens: costData.input,
              output_tokens: costData.output,
              total_tokens: costData.total,
              cost_usd: costData.cost,
              record_id: enrichedJob.id,
              record_type: "job",
              script_name: "enrich-jobs",
              used_fallback: result.usedFallback || false,
            });
          } catch (costError) {
            // Log but don't fail the enrichment if cost saving fails
            console.warn(`⚠️  Failed to save cost data for job ${enrichedJob.id}:`, costError);
          }
        }

        // Only count as success if we actually updated something
        if (isDev) {
          console.log("[enrich-jobs] Updated job", job.id);
        }

        return { success: true, job: enrichedJob };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { success: false, job, error: errorMessage };
      }
    }
  );

  // Count successes and errors (after all processing is done, no race conditions)
  for (const result of enrichmentResults) {
    if ((result as any).skip) {
      // Skip jobs that didn't need enrichment (don't count as processed)
      continue;
    }

    processed++;
    if (result.success) {
      success++;
      const source = result.job.source || 'unknown';
      bySource[source] = (bySource[source] ?? 0) + 1;
    } else {
      failed++;
    }
  }

  const durationMs = Date.now() - startTime;

  return {
    processed,
    success,
    failed,
    bySource,
    durationMs,
    hadJobs: true,
  };
}

/**
 * Run multiple batches of job enrichment with time budget
 */
export async function runEnrichJobsLoop(
  options: EnrichJobsLoopOptions = {}
): Promise<EnrichJobsLoopResult> {
  const {
    batchSize = 50,
    source,
    sources,
    maxBatches = 100,
    budgetMs = 240_000, // default aman buat Vercel
    logPrefix = "[enrich-jobs]",
  } = options;

  // Tentukan source filter yang benar
  // Priority: sources (backward compatible) > source (CLI) > ENRICHMENT_SOURCES (default)
  const sourcesToUse =
    (sources && sources.length > 0)
      ? sources
      : (source && source.length > 0)
        ? source
        : [...ENRICHMENT_SOURCES];

  console.log(logPrefix, "Using sources filter:", sourcesToUse);

  const start = Date.now();

  let totalProcessed = 0;
  let totalSuccess = 0;
  let totalFailed = 0;
  const bySource: Record<string, number> = {};
  let batches = 0;
  let doneAll = false;
  let hitTimeBudget = false;

  for (let i = 0; i < maxBatches; i++) {
    const elapsed = Date.now() - start;
    if (elapsed >= budgetMs) {
      hitTimeBudget = true;
      break;
    }

    const batch = await runEnrichJobsBatch({
      limit: batchSize,
      sources: sourcesToUse,
    });

    if (!batch.hadJobs || batch.processed === 0) {
      doneAll = true;
      break;
    }

    batches++;
    totalProcessed += batch.processed;
    totalSuccess += batch.success;
    totalFailed += batch.failed;

    for (const [source, count] of Object.entries(batch.bySource)) {
      bySource[source] = (bySource[source] ?? 0) + count;
    }

    // Kalau batch < batchSize, kemungkinan ini batch terakhir.
    if (batch.processed < batchSize) {
      // Satu loop lagi akan segera return hadJobs=false,
      // tapi kita sudah bisa asumsikan hampir habis.
      // Biar efisien, kita break di sini.
      doneAll = true;
      break;
    }
  }

  const durationMs = Date.now() - start;

  return {
    totalProcessed,
    totalSuccess,
    totalFailed,
    bySource,
    batches,
    durationMs,
    doneAll,
    hitTimeBudget,
  };
}

/**
 * Main function to run job enrichment in batches
 */
export async function runEnrichJobs(): Promise<EnrichJobsSummary> {
  const startTime = Date.now();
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
  console.log(`[enrich:jobs] Using batch size = ${MAX_JOBS_PER_RUN}`);
  console.log(
    `⏳ Model: ${model} | Batch size: ${BATCH_SIZE} | Max per run: ${MAX_JOBS_PER_RUN} | Concurrency: ${CONCURRENCY}\n`
  );

  // Initialize counters
  let processed = 0;
  let batchNumber = 0;
  let totalSuccess = 0;
  let totalErrors = 0;
  
  // Track by source
  const bySource: Record<string, number> = {};
  ENRICHMENT_SOURCES.forEach(source => {
    bySource[source] = 0;
  });

  // Main loop: process batches until limit reached or no more jobs
  while (processed < MAX_JOBS_PER_RUN) {
    batchNumber++;
    const remaining = MAX_JOBS_PER_RUN - processed;
    const fetchLimit = Math.min(BATCH_SIZE, remaining);

    console.log(`\n📦 Batch ${batchNumber}: Fetching up to ${fetchLimit} unenriched jobs...`);

    // Fetch jobs that need enrichment
    // Include ATS jobs (ashby, greenhouse) and aggregator jobs (remotive, remoteok, wwr, jobicy)
    // Only process jobs that haven't been enriched yet:
    // - job_summary is null/empty OR
    // - job_perks is null/empty OR
    // - skills is null/empty OR
    // - enriched_at is null
    // ✅ PROTECTION: Only fetch jobs with valid description (not null and length > 30)
    // NOTE: No filters blocking ATS jobs (no is_ats, is_duplicate_of_ats filters)
    const { data: jobs, error } = await supabase
      .from("jobs")
      .select(`
        id,
        title,
        company,
        company_id,
        company_logo,
        location,
        remote_type,
        employment_type,
        salary,
        description,
        description_html,
        job_summary,
        job_perks,
        skills,
        source,
        created_at,
        enriched_at
      `)
      .in("source", ENRICHMENT_SOURCES)
      .not("description", "is", null)
      .or(
        'job_summary.is.null,job_summary.eq."",job_perks.is.null,job_perks.eq."",skills.is.null,enriched_at.is.null'
      )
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
    // - description or description_html is not null/empty (required for AI enrichment)
    // - AND at least one of: job_summary missing, job_perks missing, skills missing, or enriched_at is null
    // IMPORTANT: We check for MISSING enrichment, not "too short" - ATS jobs need enrichment even if description is long
    const jobsToEnrich = jobs.filter((job) => {
      const sourceText = job.description?.trim() || stripHtml(job.description_html) || "";

      // Skip if no source text available (can't enrich without description)
      if (!sourceText || sourceText.length === 0) return false;

      // Check if enrichment fields are missing or empty
      const needsSummary = !job.job_summary || job.job_summary.trim().length < 80;
      const needsPerks = !job.job_perks || job.job_perks.trim().length < 40;
      const needsSkills = !Array.isArray(job.skills) || job.skills.length === 0;
      const needsEnrichment = needsSummary || needsPerks || needsSkills || !job.enriched_at;

      return needsEnrichment;
    });

    if (jobsToEnrich.length === 0) {
      console.log("✨ All fetched jobs already have complete enrichment (summary, perks, skills).");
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

          const { job: enrichedJob, enriched, cost: costData } = result;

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

          // Save cost data to database
          if (costData) {
            try {
              await supabase.from("ai_usage_costs").insert({
                provider: result.provider || provider,
                model,
                input_tokens: costData.input,
                output_tokens: costData.output,
                total_tokens: costData.total,
                cost_usd: costData.cost,
                record_id: enrichedJob.id,
                record_type: "job",
                script_name: "enrich-jobs",
                used_fallback: result.usedFallback || false,
              });
            } catch (costError) {
              // Log but don't fail the enrichment if cost saving fails
              console.warn(`⚠️  Failed to save cost data for job ${enrichedJob.id}:`, costError);
            }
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
    
    // Track by source - only count successfully enriched jobs
    enrichmentResults
      .filter((r) => r.success)
      .forEach((result) => {
        const source = result.job.source || 'unknown';
        if (ENRICHMENT_SOURCES.includes(source)) {
          bySource[source] = (bySource[source] || 0) + 1;
        }
      });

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

  const durationMs = Date.now() - startTime;

  // Display cost summary with comparison
  if (enrichedCount > 0) {
    const hybridConfig = getHybridConfig();
    
    console.log("\n==============================================");
    console.log(`🏁 Total enriched: ${enrichedCount}`);
    console.log(`🏁 Input tokens: ${totalInput}`);
    console.log(`🏁 Output tokens: ${totalOutput}`);
    console.log(`💸 Total cost: ~$${totalCost.toFixed(5)} USD`);
    
    // Display hybrid provider metrics
    if (hybridConfig.enabled) {
      console.log(`\n📊 Hybrid Provider Metrics:`);
      for (const [prov, metrics] of Object.entries(providerMetrics) as [AIProvider, ProviderMetrics][]) {
        const totalSuccess = metrics.primary.success + metrics.fallback.success;
        const totalFailed = metrics.primary.failed + metrics.fallback.failed;
        const totalCost = metrics.primary.cost + metrics.fallback.cost;
        const fallbackRate = totalSuccess > 0 
          ? ((metrics.fallback.success / totalSuccess) * 100).toFixed(1)
          : "0.0";
        
        if (totalSuccess > 0 || totalFailed > 0) {
          console.log(`   ${prov.toUpperCase()}:`);
          console.log(`      Primary: ${metrics.primary.success} success, ${metrics.primary.failed} failed, $${metrics.primary.cost.toFixed(5)}`);
          console.log(`      Fallback: ${metrics.fallback.success} success, ${metrics.fallback.failed} failed, $${metrics.fallback.cost.toFixed(5)}`);
          console.log(`      Fallback rate: ${fallbackRate}%`);
        }
      }
    }
    
    // Compare with other provider
    const otherProvider: AIProvider = provider === "openai" ? "deepseek" : "openai";
    const comparison = compareProviderCosts(totalInput, totalOutput, provider, otherProvider);
    
    if (comparison.savings !== 0) {
      const savingsSign = comparison.savings > 0 ? "saved" : "more expensive";
      const savingsAbs = Math.abs(comparison.savings);
      console.log(`\n📊 Cost Comparison (if using single provider):`);
      console.log(`   ${provider.toUpperCase()}: $${comparison.cost1.toFixed(5)}`);
      console.log(`   ${otherProvider.toUpperCase()}: $${comparison.cost2.toFixed(5)}`);
      console.log(`   💰 ${savingsSign}: $${savingsAbs.toFixed(5)} (${comparison.savingsPercentage}%)`);
    }
    
    console.log("==============================================");

    // Save summary to Supabase (keep backward compatibility with openai_usage_logs)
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

  // Final summary
  console.log(`\n✨ Enrichment run complete!`);
  console.log(`   ✅ Successfully enriched: ${totalSuccess}`);
  console.log(`   ❌ Errors: ${totalErrors}`);
  console.log(`   📊 Total processed: ${processed}`);
  console.log(`   📊 By source:`);
  Object.entries(bySource).forEach(([source, count]) => {
    if (count > 0) {
      console.log(`      - ${source}: ${count}`);
    }
  });

  // Return summary for Discord logging
  return {
    totalProcessed: processed,
    totalSuccess,
    totalFailed: totalErrors,
    bySource,
    durationMs,
  };
}

// CLI entrypoint
if (require.main === module) {
  runEnrichJobs()
    .then((summary) => {
      console.log("✅ enrich:jobs finished.");
      console.log("Summary:", JSON.stringify(summary, null, 2));
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ enrich:jobs failed:", err);
      process.exit(1);
    });
}
