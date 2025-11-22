// Usage:
// 1) Ensure env: OPENAI_API_KEY, DEEPSEEK_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npx tsx scripts/ab-test-deepseek-openai.ts
//
// A/B Testing Script: Compare DeepSeek vs OpenAI Quality
// - Fetches 10 sample jobs from production database
// - Processes each job with both OpenAI (gpt-4o-mini) and DeepSeek (deepseek-chat)
// - Uses identical prompts and parameters
// - Compares results field-by-field
// - Calculates metrics: success rate, JSON validity, field completeness
// - Provides recommendations based on results

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { stripHtml } from "../lib/html";
import { estimateCost, type TokenUsage } from "../lib/ai/cost";
import { createAIProviderClient, type AIProvider } from "../lib/ai/provider";

const SAMPLE_SIZE = 10;

type Job = {
  id: string;
  title: string;
  company: string | null;
  location: string | null;
  description: string | null;
  description_html: string | null;
};

type EnrichedJob = {
  job_summary: string | null;
  job_perks: string | null;
  skills: string[] | null;
};

type ProviderResult = {
  provider: AIProvider;
  model: string;
  success: boolean;
  enriched: EnrichedJob | null;
  error?: string;
  usage?: TokenUsage;
  cost?: number;
  responseTime?: number;
  jsonValid?: boolean;
};

type JobComparison = {
  job: Job;
  openai: ProviderResult;
  deepseek: ProviderResult;
};

type Metrics = {
  provider: AIProvider;
  successRate: number;
  jsonValidityRate: number;
  avgFieldCompleteness: number;
  avgResponseTime: number;
  totalCost: number;
  totalTokens: number;
  fieldCompleteness: {
    job_summary: number;
    job_perks: number;
    skills: number;
  };
};

/**
 * Build enrichment prompt (same as enrich-jobs.ts)
 */
function buildEnrichmentPrompt(job: Job): string {
  const sourceText = job.description?.trim() || stripHtml(job.description_html) || "";

  return `You are helping enrich a database of remote jobs for a job board.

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
}

/**
 * Process job with a specific provider
 */
async function processJobWithProvider(
  job: Job,
  provider: AIProvider,
  model: string
): Promise<ProviderResult> {
  const startTime = Date.now();
  
  try {
    const client = createAIProviderClient({
      provider,
      apiKey: provider === "deepseek" 
        ? process.env.DEEPSEEK_API_KEY! 
        : process.env.OPENAI_API_KEY!,
      baseURL: provider === "deepseek" ? "https://api.deepseek.com" : undefined,
    });

    const prompt = buildEnrichmentPrompt(job);
    
    if (!prompt || prompt.length === 0) {
      return {
        provider,
        model,
        success: false,
        enriched: null,
        error: "No description available",
      };
    }

    const response = await client.chat.completions.create({
      model,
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

    const responseTime = Date.now() - startTime;
    const content = response.choices[0]?.message?.content;
    
    if (!content) {
      return {
        provider,
        model,
        success: false,
        enriched: null,
        error: "No content in response",
        responseTime,
      };
    }

    // Try to parse JSON
    let enriched: EnrichedJob;
    let jsonValid = true;
    
    try {
      enriched = JSON.parse(content);
    } catch (e) {
      jsonValid = false;
      return {
        provider,
        model,
        success: false,
        enriched: null,
        error: `Invalid JSON: ${e instanceof Error ? e.message : String(e)}`,
        responseTime,
        jsonValid: false,
      };
    }

    // Track usage and cost
    const usage = response.usage
      ? {
          prompt_tokens: response.usage.prompt_tokens || 0,
          completion_tokens: response.usage.completion_tokens || 0,
          total_tokens: response.usage.total_tokens || 0,
        }
      : undefined;

    const cost = usage ? estimateCost({
      inTokens: usage.prompt_tokens,
      outTokens: usage.completion_tokens,
      provider,
    }) : undefined;

    return {
      provider,
      model,
      success: true,
      enriched,
      usage,
      cost,
      responseTime,
      jsonValid: true,
    };
  } catch (error) {
    const responseTime = Date.now() - startTime;
    return {
      provider,
      model,
      success: false,
      enriched: null,
      error: error instanceof Error ? error.message : String(error),
      responseTime,
    };
  }
}

/**
 * Calculate field completeness for a result
 */
function calculateFieldCompleteness(result: ProviderResult): {
  job_summary: number;
  job_perks: number;
  skills: number;
} {
  if (!result.success || !result.enriched) {
    return { job_summary: 0, job_perks: 0, skills: 0 };
  }

  const enriched = result.enriched;
  
  const job_summary = enriched.job_summary && enriched.job_summary.trim().length >= 40 ? 1 : 0;
  const job_perks = enriched.job_perks && enriched.job_perks.trim().length >= 20 ? 1 : 0;
  const skills = Array.isArray(enriched.skills) && enriched.skills.length >= 3 ? 1 : 0;

  return { job_summary, job_perks, skills };
}

/**
 * Calculate metrics for a provider
 */
function calculateMetrics(comparisons: JobComparison[], provider: AIProvider): Metrics {
  const providerResults = comparisons.map(c => 
    provider === "openai" ? c.openai : c.deepseek
  );

  const successCount = providerResults.filter(r => r.success).length;
  const jsonValidCount = providerResults.filter(r => r.jsonValid === true).length;
  
  const fieldCompleteness = providerResults.reduce(
    (acc, r) => {
      const completeness = calculateFieldCompleteness(r);
      return {
        job_summary: acc.job_summary + completeness.job_summary,
        job_perks: acc.job_perks + completeness.job_perks,
        skills: acc.skills + completeness.skills,
      };
    },
    { job_summary: 0, job_perks: 0, skills: 0 }
  );

  const avgFieldCompleteness = 
    (fieldCompleteness.job_summary + fieldCompleteness.job_perks + fieldCompleteness.skills) / 
    (comparisons.length * 3);

  const responseTimes = providerResults
    .filter(r => r.responseTime !== undefined)
    .map(r => r.responseTime!);
  const avgResponseTime = responseTimes.length > 0
    ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length
    : 0;

  const totalCost = providerResults
    .filter(r => r.cost !== undefined)
    .reduce((sum, r) => sum + (r.cost || 0), 0);

  const totalTokens = providerResults
    .filter(r => r.usage !== undefined)
    .reduce((sum, r) => sum + (r.usage?.total_tokens || 0), 0);

  return {
    provider,
    successRate: (successCount / comparisons.length) * 100,
    jsonValidityRate: (jsonValidCount / comparisons.length) * 100,
    avgFieldCompleteness: avgFieldCompleteness * 100,
    avgResponseTime,
    totalCost,
    totalTokens,
    fieldCompleteness: {
      job_summary: (fieldCompleteness.job_summary / comparisons.length) * 100,
      job_perks: (fieldCompleteness.job_perks / comparisons.length) * 100,
      skills: (fieldCompleteness.skills / comparisons.length) * 100,
    },
  };
}

/**
 * Format comparison table
 */
function formatComparisonTable(comparisons: JobComparison[]): string {
  const rows: string[] = [];
  
  // Header
  rows.push("┌─────┬─────────────────────────────────────────────────────────────────────────────┬─────────────────────────────────────────────────────────────────────────────┐");
  rows.push("│ Job │ OpenAI (gpt-4o-mini)                                                       │ DeepSeek (deepseek-chat)                                                  │");
  rows.push("├─────┼─────────────────────────────────────────────────────────────────────────────┼─────────────────────────────────────────────────────────────────────────────┤");
  
  comparisons.forEach((comp, idx) => {
    const jobTitle = comp.job.title.substring(0, 50).padEnd(50);
    const openaiStatus = comp.openai.success ? "✅" : "❌";
    const deepseekStatus = comp.deepseek.success ? "✅" : "❌";
    
    rows.push(`│ ${String(idx + 1).padStart(3)} │ ${openaiStatus} ${jobTitle} │ ${deepseekStatus} ${jobTitle} │`);
    
    // Field-by-field comparison
    if (comp.openai.success && comp.deepseek.success) {
      const o = comp.openai.enriched!;
      const d = comp.deepseek.enriched!;
      
      // Job Summary
      const oSummary = o.job_summary ? `${o.job_summary.length} chars` : "missing";
      const dSummary = d.job_summary ? `${d.job_summary.length} chars` : "missing";
      rows.push(`│     │   Summary: ${oSummary.padEnd(50)} │   Summary: ${dSummary.padEnd(50)} │`);
      
      // Job Perks
      const oPerks = o.job_perks ? `${o.job_perks.length} chars` : "missing";
      const dPerks = d.job_perks ? `${d.job_perks.length} chars` : "missing";
      rows.push(`│     │   Perks: ${oPerks.padEnd(52)} │   Perks: ${dPerks.padEnd(52)} │`);
      
      // Skills
      const oSkills = Array.isArray(o.skills) ? `${o.skills.length} skills` : "missing";
      const dSkills = Array.isArray(d.skills) ? `${d.skills.length} skills` : "missing";
      rows.push(`│     │   Skills: ${oSkills.padEnd(51)} │   Skills: ${dSkills.padEnd(51)} │`);
      
      // Cost & Time
      const oCost = comp.openai.cost ? `$${comp.openai.cost.toFixed(6)}` : "N/A";
      const dCost = comp.deepseek.cost ? `$${comp.deepseek.cost.toFixed(6)}` : "N/A";
      const oTime = comp.openai.responseTime ? `${comp.openai.responseTime}ms` : "N/A";
      const dTime = comp.deepseek.responseTime ? `${comp.deepseek.responseTime}ms` : "N/A";
      rows.push(`│     │   Cost: ${oCost.padEnd(53)} │   Cost: ${dCost.padEnd(53)} │`);
      rows.push(`│     │   Time: ${oTime.padEnd(52)} │   Time: ${dTime.padEnd(52)} │`);
    } else {
      if (!comp.openai.success) {
        rows.push(`│     │   Error: ${(comp.openai.error || "Unknown").substring(0, 50).padEnd(50)} │`);
      }
      if (!comp.deepseek.success) {
        rows.push(`│     │                                                                     │   Error: ${(comp.deepseek.error || "Unknown").substring(0, 50).padEnd(50)} │`);
      }
    }
    
    rows.push("├─────┼─────────────────────────────────────────────────────────────────────────────┼─────────────────────────────────────────────────────────────────────────────┤");
  });
  
  rows.push("└─────┴─────────────────────────────────────────────────────────────────────────────┴─────────────────────────────────────────────────────────────────────────────┘");
  
  return rows.join("\n");
}

/**
 * Format metrics table
 */
function formatMetricsTable(openaiMetrics: Metrics, deepseekMetrics: Metrics): string {
  const rows: string[] = [];
  
  rows.push("╔═══════════════════════════════════════════════════════════════════════════════════════════════════════╗");
  rows.push("║                                    METRICS COMPARISON                                                  ║");
  rows.push("╠═══════════════════════════════════════════════════════════════════════════════════════════════════════╣");
  rows.push("║ Metric                    │ OpenAI (gpt-4o-mini) │ DeepSeek (deepseek-chat) │ Winner                ║");
  rows.push("╠═══════════════════════════════════════════════════════════════════════════════════════════════════════╣");
  
  // Success Rate
  const successWinner = openaiMetrics.successRate >= deepseekMetrics.successRate ? "OpenAI" : "DeepSeek";
  rows.push(`║ Success Rate               │ ${openaiMetrics.successRate.toFixed(1)}%${" ".repeat(15)} │ ${deepseekMetrics.successRate.toFixed(1)}%${" ".repeat(15)} │ ${successWinner.padEnd(20)} ║`);
  
  // JSON Validity
  const jsonWinner = openaiMetrics.jsonValidityRate >= deepseekMetrics.jsonValidityRate ? "OpenAI" : "DeepSeek";
  rows.push(`║ JSON Validity Rate         │ ${openaiMetrics.jsonValidityRate.toFixed(1)}%${" ".repeat(15)} │ ${deepseekMetrics.jsonValidityRate.toFixed(1)}%${" ".repeat(15)} │ ${jsonWinner.padEnd(20)} ║`);
  
  // Field Completeness
  const completenessWinner = openaiMetrics.avgFieldCompleteness >= deepseekMetrics.avgFieldCompleteness ? "OpenAI" : "DeepSeek";
  rows.push(`║ Avg Field Completeness     │ ${openaiMetrics.avgFieldCompleteness.toFixed(1)}%${" ".repeat(15)} │ ${deepseekMetrics.avgFieldCompleteness.toFixed(1)}%${" ".repeat(15)} │ ${completenessWinner.padEnd(20)} ║`);
  
  // Job Summary Completeness
  rows.push(`║   - Job Summary            │ ${openaiMetrics.fieldCompleteness.job_summary.toFixed(1)}%${" ".repeat(15)} │ ${deepseekMetrics.fieldCompleteness.job_summary.toFixed(1)}%${" ".repeat(15)} │                        ║`);
  
  // Job Perks Completeness
  rows.push(`║   - Job Perks              │ ${openaiMetrics.fieldCompleteness.job_perks.toFixed(1)}%${" ".repeat(15)} │ ${deepseekMetrics.fieldCompleteness.job_perks.toFixed(1)}%${" ".repeat(15)} │                        ║`);
  
  // Skills Completeness
  rows.push(`║   - Skills                 │ ${openaiMetrics.fieldCompleteness.skills.toFixed(1)}%${" ".repeat(15)} │ ${deepseekMetrics.fieldCompleteness.skills.toFixed(1)}%${" ".repeat(15)} │                        ║`);
  
  // Response Time
  const timeWinner = openaiMetrics.avgResponseTime <= deepseekMetrics.avgResponseTime ? "OpenAI" : "DeepSeek";
  rows.push(`║ Avg Response Time          │ ${openaiMetrics.avgResponseTime.toFixed(0)}ms${" ".repeat(15)} │ ${deepseekMetrics.avgResponseTime.toFixed(0)}ms${" ".repeat(15)} │ ${timeWinner.padEnd(20)} ║`);
  
  // Total Cost
  const costSavings = openaiMetrics.totalCost - deepseekMetrics.totalCost;
  const costSavingsPercent = openaiMetrics.totalCost > 0 
    ? (costSavings / openaiMetrics.totalCost) * 100 
    : 0;
  const costWinner = costSavings > 0 ? "DeepSeek" : "OpenAI";
  rows.push(`║ Total Cost                 │ $${openaiMetrics.totalCost.toFixed(6)}${" ".repeat(12)} │ $${deepseekMetrics.totalCost.toFixed(6)}${" ".repeat(12)} │ ${costWinner.padEnd(20)} ║`);
  rows.push(`║ Cost Savings               │ ${costSavings >= 0 ? "+" : ""}$${Math.abs(costSavings).toFixed(6)} (${costSavingsPercent.toFixed(1)}%)${" ".repeat(8)} │                        │                        ║`);
  
  // Total Tokens
  rows.push(`║ Total Tokens               │ ${openaiMetrics.totalTokens.toLocaleString()}${" ".repeat(12)} │ ${deepseekMetrics.totalTokens.toLocaleString()}${" ".repeat(12)} │                        ║`);
  
  rows.push("╚═══════════════════════════════════════════════════════════════════════════════════════════════════════╝");
  
  return rows.join("\n");
}

/**
 * Generate recommendations
 */
function generateRecommendations(openaiMetrics: Metrics, deepseekMetrics: Metrics): string {
  const recommendations: string[] = [];
  
  recommendations.push("\n📊 RECOMMENDATIONS:");
  recommendations.push("=".repeat(80));
  
  // Quality comparison
  const qualityDiff = openaiMetrics.avgFieldCompleteness - deepseekMetrics.avgFieldCompleteness;
  if (Math.abs(qualityDiff) < 5) {
    recommendations.push("✅ Quality: Both providers show similar quality (difference < 5%)");
  } else if (qualityDiff > 0) {
    recommendations.push(`⚠️  Quality: OpenAI shows ${qualityDiff.toFixed(1)}% better field completeness`);
  } else {
    recommendations.push(`✅ Quality: DeepSeek shows ${Math.abs(qualityDiff).toFixed(1)}% better field completeness`);
  }
  
  // Cost comparison
  const costSavings = openaiMetrics.totalCost - deepseekMetrics.totalCost;
  const costSavingsPercent = openaiMetrics.totalCost > 0 
    ? (costSavings / openaiMetrics.totalCost) * 100 
    : 0;
  
  if (costSavings > 0) {
    recommendations.push(`💰 Cost: DeepSeek saves $${costSavings.toFixed(6)} (${costSavingsPercent.toFixed(1)}%) compared to OpenAI`);
  } else {
    recommendations.push(`💰 Cost: OpenAI is $${Math.abs(costSavings).toFixed(6)} cheaper (${Math.abs(costSavingsPercent).toFixed(1)}%)`);
  }
  
  // Success rate
  const successDiff = openaiMetrics.successRate - deepseekMetrics.successRate;
  if (Math.abs(successDiff) < 5) {
    recommendations.push("✅ Reliability: Both providers show similar success rates");
  } else if (successDiff > 0) {
    recommendations.push(`⚠️  Reliability: OpenAI has ${successDiff.toFixed(1)}% higher success rate`);
  } else {
    recommendations.push(`✅ Reliability: DeepSeek has ${Math.abs(successDiff).toFixed(1)}% higher success rate`);
  }
  
  // JSON validity
  const jsonDiff = openaiMetrics.jsonValidityRate - deepseekMetrics.jsonValidityRate;
  if (Math.abs(jsonDiff) < 5) {
    recommendations.push("✅ JSON Validity: Both providers show similar JSON validity");
  } else if (jsonDiff > 0) {
    recommendations.push(`⚠️  JSON Validity: OpenAI has ${jsonDiff.toFixed(1)}% better JSON validity`);
  } else {
    recommendations.push(`✅ JSON Validity: DeepSeek has ${Math.abs(jsonDiff).toFixed(1)}% better JSON validity`);
  }
  
  // Response time
  const timeDiff = openaiMetrics.avgResponseTime - deepseekMetrics.avgResponseTime;
  if (Math.abs(timeDiff) < 500) {
    recommendations.push("✅ Speed: Both providers show similar response times");
  } else if (timeDiff < 0) {
    recommendations.push(`✅ Speed: OpenAI is ${Math.abs(timeDiff).toFixed(0)}ms faster`);
  } else {
    recommendations.push(`✅ Speed: DeepSeek is ${timeDiff.toFixed(0)}ms faster`);
  }
  
  // Overall recommendation
  recommendations.push("\n🎯 OVERALL RECOMMENDATION:");
  recommendations.push("-".repeat(80));
  
  const qualityScore = (openaiMetrics.avgFieldCompleteness + openaiMetrics.successRate) / 2;
  const deepseekQualityScore = (deepseekMetrics.avgFieldCompleteness + deepseekMetrics.successRate) / 2;
  
  if (costSavings > 0 && Math.abs(qualityScore - deepseekQualityScore) < 10) {
    recommendations.push("✅ RECOMMEND: DeepSeek");
    recommendations.push("   Reason: Significant cost savings with comparable quality");
  } else if (qualityScore > deepseekQualityScore + 10) {
    recommendations.push("✅ RECOMMEND: OpenAI");
    recommendations.push("   Reason: Better quality outweighs cost difference");
  } else if (deepseekQualityScore > qualityScore + 10) {
    recommendations.push("✅ RECOMMEND: DeepSeek");
    recommendations.push("   Reason: Better quality and cost savings");
  } else {
    recommendations.push("✅ RECOMMEND: DeepSeek (for cost) or OpenAI (for consistency)");
    recommendations.push("   Reason: Similar quality, choose based on cost vs. established provider preference");
  }
  
  return recommendations.join("\n");
}

/**
 * Main function
 */
async function main() {
  console.log("🚀 Starting A/B Test: DeepSeek vs OpenAI");
  console.log("=".repeat(80));
  
  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const deepseekKey = process.env.DEEPSEEK_API_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  if (!openaiKey) {
    throw new Error("Missing required environment variable: OPENAI_API_KEY");
  }

  if (!deepseekKey) {
    throw new Error("Missing required environment variable: DEEPSEEK_API_KEY");
  }

  // Initialize Supabase client
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Fetch sample jobs from production
  console.log(`\n📥 Fetching ${SAMPLE_SIZE} sample jobs from production...`);
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select(`
      id,
      title,
      company,
      location,
      description,
      description_html
    `)
    .not("description", "is", null)
    .order("created_at", { ascending: false })
    .limit(SAMPLE_SIZE);

  if (error) {
    throw new Error(`Error fetching jobs: ${error.message}`);
  }

  if (!jobs || jobs.length === 0) {
    throw new Error("No jobs found in database");
  }

  console.log(`✅ Found ${jobs.length} jobs\n`);

  // Process each job with both providers
  const comparisons: JobComparison[] = [];
  
  for (let i = 0; i < jobs.length; i++) {
    const job = jobs[i];
    console.log(`\n[${i + 1}/${jobs.length}] Processing: ${job.title} @ ${job.company || "Unknown"}`);
    
    console.log("  🤖 Processing with OpenAI...");
    const openaiResult = await processJobWithProvider(job, "openai", "gpt-4o-mini");
    
    console.log("  🚀 Processing with DeepSeek...");
    const deepseekResult = await processJobWithProvider(job, "deepseek", "deepseek-chat");
    
    comparisons.push({
      job,
      openai: openaiResult,
      deepseek: deepseekResult,
    });
    
    console.log(`  ✅ OpenAI: ${openaiResult.success ? "Success" : `Failed (${openaiResult.error})`}`);
    console.log(`  ✅ DeepSeek: ${deepseekResult.success ? "Success" : `Failed (${deepseekResult.error})`}`);
  }

  // Calculate metrics
  console.log("\n\n📊 Calculating metrics...");
  const openaiMetrics = calculateMetrics(comparisons, "openai");
  const deepseekMetrics = calculateMetrics(comparisons, "deepseek");

  // Display results
  console.log("\n" + "=".repeat(80));
  console.log("RESULTS");
  console.log("=".repeat(80));
  
  console.log("\n" + formatComparisonTable(comparisons));
  console.log("\n" + formatMetricsTable(openaiMetrics, deepseekMetrics));
  console.log(generateRecommendations(openaiMetrics, deepseekMetrics));
  
  // Additional insights
  console.log("\n\n💡 ADDITIONAL INSIGHTS:");
  console.log("=".repeat(80));
  
  // Field-by-field comparison
  const fieldComparisons = comparisons
    .filter(c => c.openai.success && c.deepseek.success)
    .map(c => {
      const o = c.openai.enriched!;
      const d = c.deepseek.enriched!;
      
      return {
        job: c.job.title,
        summary: {
          openai: o.job_summary?.length || 0,
          deepseek: d.job_summary?.length || 0,
        },
        perks: {
          openai: o.job_perks?.length || 0,
          deepseek: d.job_perks?.length || 0,
        },
        skills: {
          openai: Array.isArray(o.skills) ? o.skills.length : 0,
          deepseek: Array.isArray(d.skills) ? d.skills.length : 0,
        },
      };
    });
  
  console.log("\nField-by-field length comparison:");
  fieldComparisons.forEach((fc, idx) => {
    console.log(`\n${idx + 1}. ${fc.job}`);
    console.log(`   Summary: OpenAI ${fc.summary.openai} chars vs DeepSeek ${fc.summary.deepseek} chars`);
    console.log(`   Perks: OpenAI ${fc.perks.openai} chars vs DeepSeek ${fc.perks.deepseek} chars`);
    console.log(`   Skills: OpenAI ${fc.skills.openai} skills vs DeepSeek ${fc.skills.deepseek} skills`);
  });
  
  console.log("\n✅ A/B Test Complete!");
}

// Run if executed directly
if (require.main === module) {
  main()
    .then(() => {
      process.exit(0);
    })
    .catch((err) => {
      console.error("❌ A/B Test failed:", err);
      process.exit(1);
    });
}

