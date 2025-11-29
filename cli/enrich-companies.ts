// Usage:
// 1. Set env: OPENAI_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2. Install OpenAI package: npm install openai
// 3. Run: npx tsx scripts/enrich-companies.ts
//    or add a script in package.json: "enrich:companies": "tsx scripts/enrich-companies.ts"
//
// Optimized for daily cron execution with cost optimization:
// - Uses gpt-4o-mini (~80% cost reduction)
// - Only enriches companies with missing critical fields
// - Processes multiple batches automatically until no more unenriched companies or MAX_COMPANIES_PER_RUN
// - Idempotent: safe to run multiple times

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { getCompanyLogoUrl, shouldUpdateLogo, getLogoSource } from "@/lib/media/logo";
import { inferCompanyHostFromJobUrls, parseHost, normalizeHost, isBlockedHost, inferHostFromName } from "@/lib/utils/domain";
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

// Batch configuration
const BATCH_SIZE = 10; // Per-batch size for cost/control
const MAX_COMPANIES_PER_RUN = 100; // Hard cap for one CLI run

/**
 * Clean a value from OpenAI response, filtering out uninformative values.
 * Returns null if the value is empty, "-", "Unknown", "N/A", or too short.
 */
function cleanValue(v: string | null | undefined): string | null {
  if (!v) return null;
  const trimmed = v.trim();
  if (!trimmed) return null;

  const lower = trimmed.toLowerCase();

  // Jangan pakai nilai yang tidak informatif
  if (
    trimmed === "-" ||
    lower === "unknown" ||
    lower === "n/a" ||
    lower === "not specified"
  ) {
    return null;
  }

  // Kalau terlalu pendek (1 karakter), anggap ga valid
  if (trimmed.length < 2) return null;

  return trimmed;
}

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

type EnrichBatchResult = {
  enrichedCount: number;
  skippedCount: number;
  rawCount: number;
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
  estCostUsd: number;
};

export type EnrichCompaniesSummary = {
  totalEnriched: number;
  totalSkipped: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalEstimatedCostUsd: number;
  batches: number;
  durationMs: number;
};

type CompanyRow = {
  id: string;
  name: string | null;
  slug: string | null;
  website_url: string | null;
  careers_url: string | null;
  logo_url: string | null;
  description: string | null;
  remote_policy: string | null;
  industry: string | null;
  headquarters: string | null;
  team_size: string | null;
  founded_year: number | null;
  linkedin_url: string | null;
  culture: string | null;
  company_values: string | null;
  benefits: string | null;
  tagline: string | null;
  enriched_at: string | null;
  domain: string | null;
};

type EnrichedCompany = {
  industry: string | null;
  headquarters: string | null;
  team_size: string | null;
  founded_year: number | null;
  remote_policy: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  description: string | null;
  culture: string | null;
  company_values: string | null;
  benefits: string | null;
  tagline: string | null;
};

const MIN_LEN = 60;

function isBlank(text: string | null | undefined): boolean {
  if (!text) return true;
  return text.replace(/\s+/g, " ").trim().length < MIN_LEN;
}

function needsEnrichment(company: CompanyRow): boolean {
  const hasDescription =
    company.description && company.description.trim().length >= MIN_LEN;
  const hasIndustry =
    company.industry && company.industry.trim().length > 0;
  const hasRemotePolicy =
    company.remote_policy && company.remote_policy.trim().length > 0;

  const hasDomain =
    company.domain && company.domain.trim().length > 0;
  const hasWebsite =
    company.website_url && company.website_url.trim().length > 0;
  const hasLogo =
    company.logo_url && company.logo_url.trim().length > 0;

  const missingCoreText =
    !hasDescription || !hasIndustry || !hasRemotePolicy;
  const missingWebPresence =
    !hasDomain || !hasWebsite || !hasLogo;

  // Karena query sudah filter enriched_at IS NULL,
  // di sini cukup cek apakah masih ada field penting yang bolong.
  return missingCoreText || missingWebPresence;
}

async function runEnrichBatch(
  supabase: any,
  openai: OpenAI,
  batchSize: number
): Promise<EnrichBatchResult> {
  // Fetch companies that need enrichment
  // Filter: only unenriched companies (enriched_at IS NULL) with missing important fields OR web presence
  // Treat empty strings as unenriched
  const { data: companies, error } = await supabase
    .from("companies")
    .select(`
      id,
      name,
      slug,
      website_url,
      careers_url,
      logo_url,
      description,
      remote_policy,
      industry,
      headquarters,
      team_size,
      founded_year,
      linkedin_url,
      culture,
      company_values,
      benefits,
      tagline,
      domain,
      enriched_at
    `)
    .is("enriched_at", null)
    .or(
      [
        // Text fields belum lengkap
        'industry.is.null',
        'industry.eq.""',
        'remote_policy.is.null',
        'remote_policy.eq.""',
        'description.is.null',
        'description.eq.""',
        // Web presence belum lengkap
        'domain.is.null',
        'domain.eq.""',
        'website_url.is.null',
        'website_url.eq.""',
        'logo_url.is.null',
        'logo_url.eq.""',
      ].join(",")
    )
    .order("name", { ascending: true })
    .limit(100);

  if (error) {
    console.error("❌ Error fetching companies:", error.message);
    throw new Error(`Error fetching companies: ${error.message}`);
  }

  const rawCount = companies?.length || 0;

  if (rawCount === 0) {
    return {
      enrichedCount: 0,
      skippedCount: 0,
      rawCount: 0,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      estCostUsd: 0,
    };
  }

  console.log(`📊 Raw unenriched companies fetched from DB: ${rawCount}`);

  // Filter companies that need enrichment using the helper function
  const companiesToEnrich = (companies ?? [])
    .filter((c: any) => needsEnrichment(c as CompanyRow))
    .map((c: any) => c as CompanyRow)
    .slice(0, batchSize);

  const skippedCount = rawCount - companiesToEnrich.length;

  if (companiesToEnrich.length === 0) {
    console.log("✨ All fetched companies already have sufficiently complete data.");
    if (skippedCount > 0) {
      console.log(`💾 Skipped ${skippedCount} records in this batch (no extra enrichment needed).`);
    }
    return {
      enrichedCount: 0,
      skippedCount,
      rawCount,
      inputTokens: 0,
      outputTokens: 0,
      totalTokens: 0,
      estCostUsd: 0,
    };
  }

  console.log(`📊 Companies to enrich in this run: ${companiesToEnrich.length}`);
  if (skippedCount > 0) {
    console.log(`💾 Skipped ${skippedCount} records in this batch (already decent).`);
  }
  
  // Estimate cost
  console.log(`💰 Estimated cost this run ≈ $0.01–$0.03 (based on ${companiesToEnrich.length} enrichments)\n`);

  // Enrich each company
  let batchInputTokens = 0;
  let batchOutputTokens = 0;
  let batchEnrichedCount = 0;
  let successCount = 0;
  let errorCount = 0;

  for (const company of companiesToEnrich) {
    try {
      console.log(`🔍 Enriching: ${company.name}`);

      // Build prompt
      const prompt = `You are helping enrich a database of remote-friendly companies for a job board.

Given the following company info:

- Name: ${company.name}
- Optional website: ${company.website_url || ""}

Infer and return the best-guess values for these fields, based on public knowledge and reasonable assumptions. If you are unsure, use null.

For the "description" field, write 4–6 full sentences (roughly 300–600 characters) that describe:
- what the company does,
- who their typical customers or users are,
- their main product or services,
- and, if relevant, their remote or distributed work culture.

The tone should be neutral, factual and concise, but still helpful for job seekers evaluating whether they want to work there.

For the "culture" field, summarize the company's working culture, collaboration style, and what it's like to work there in 2–4 sentences.

For the "company_values" field, list 3–6 core values or principles as a single plain-text paragraph or bullet-style sentence (no need for actual bullet characters).

For the "benefits" field, summarize the typical benefits & perks (e.g. remote work, health benefits, learning budget, equity, etc.) in 2–4 sentences. It's okay to generalize based on typical remote/tech companies in that industry.

For the "tagline" field, write a single concise sentence (maximum ~140 characters) that clearly explains what the company does - their main product or service. Focus on function/product, not on founding year, team size, or other metadata. Keep it clear and informative.

Return ONLY valid JSON with this exact shape:

{
  "industry": string | null,
  "headquarters": string | null,
  "team_size": string | null,
  "founded_year": number | null,
  "remote_policy": string | null,
  "website_url": string | null,
  "linkedin_url": string | null,
  "description": string | null,
  "culture": string | null,
  "company_values": string | null,
  "benefits": string | null,
  "tagline": string | null}`;

      // Hybrid routing: try primary provider first, fallback to alternate if it fails
      const hybridConfig = getHybridConfig();
      let usedProvider: AIProvider;
      let usedFallback = false;
      let response: OpenAI.Chat.Completions.ChatCompletion;

      if (hybridConfig.enabled) {
        const { provider: primaryProvider } = selectHybridProvider();
        const alternateProvider = getAlternateProvider(primaryProvider);
        
        try {
          // Try primary provider
          const primaryKey = getProviderApiKey(primaryProvider);
          if (!primaryKey) {
            throw new Error(`Missing API key for ${primaryProvider}`);
          }
          
          console.log(`🤖 [Company ${company.name}] Using ${primaryProvider.toUpperCase()} (primary)`);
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
          console.warn(`⚠️  [Company ${company.name}] ${primaryProvider.toUpperCase()} failed: ${primaryError?.message || 'Unknown error'}. Falling back to ${alternateProvider.toUpperCase()}`);
          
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
        costData = { input, output, total, cost };

        batchInputTokens += input;
        batchOutputTokens += output;
        batchEnrichedCount++;

        // Track provider metrics
        if (usedFallback) {
          providerMetrics[usedProvider].fallback.success++;
          providerMetrics[usedProvider].fallback.cost += cost;
        } else {
          providerMetrics[usedProvider].primary.success++;
          providerMetrics[usedProvider].primary.cost += cost;
        }

        const fallbackLabel = usedFallback ? " (fallback)" : "";
        console.log(`📊 Tokens → in: ${input}, out: ${output}, total: ${total}`);
        console.log(`💰 Est. cost: ~$${cost.toFixed(5)} USD (${usedProvider.toUpperCase()}${fallbackLabel})`);
        console.log("─────────────────────────────");
      }

      // Parse response
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No content in OpenAI response");
      }

      const enriched: EnrichedCompany = JSON.parse(content);

      // ROBUST DOMAIN INFERENCE: Multi-source fallback chain
      // Priority: AI website_url → AI domain → LLM inference → name inference → job URLs
      let finalDomain: string | null = null;

      // 1) AI → website_url (highest priority if AI returns valid URL)
      if (enriched.website_url) {
        const parsed = parseHost(enriched.website_url);
        if (parsed) {
          finalDomain = parsed;
          if (process.env.DEBUG) {
            console.log(`🔍 [${company.name}] Domain from AI website_url: ${parsed}`);
          }
        }
      }

      // 2) AI → domain (if model provides domain directly in future)
      const enrichedWithDomain = enriched as EnrichedCompany & { domain?: string };
      if (!finalDomain && enrichedWithDomain.domain) {
        const parsed = parseHost(enrichedWithDomain.domain);
        if (parsed) {
          finalDomain = parsed;
          if (process.env.DEBUG) {
            console.log(`🔍 [${company.name}] Domain from AI domain field: ${parsed}`);
          }
        }
      }

      // 3) LLM inference from existing company URLs (linkedin, careers, website)
      if (!finalDomain && !company.domain) {
        const candidates = [
          { name: 'linkedin_url', url: company.linkedin_url },
          { name: 'careers_url', url: company.careers_url },
          { name: 'website_url', url: company.website_url },
        ];

        for (const candidate of candidates) {
          if (candidate.url) {
            const parsed = parseHost(candidate.url);
            const blocked = parsed ? false : (candidate.url ? isBlockedHost(candidate.url.toLowerCase()) : false);

            if (process.env.DEBUG) {
              console.log(`🔍 [${company.name}] ${candidate.name}:`, {
                raw: candidate.url,
                parsed,
                blocked,
              });
            }

            if (parsed) {
              finalDomain = parsed;
              break;
            }
          }
        }
      }

      // 4) Name inference fallback
      if (!finalDomain && company.name) {
        const fromName = inferHostFromName(company.name);
        if (fromName) {
          finalDomain = fromName;
          if (process.env.DEBUG) {
            console.log(`🔍 [${company.name}] Inferred from name: ${fromName}`);
          }
        }
      }

      // 5) Job URLs inference (last resort)
      if (!finalDomain) {
        try {
          const { data: jobs } = await supabase
            .from("jobs")
            .select("source_url, apply_url")
            .eq("company_id", company.id)
            .limit(5);

          if (jobs && jobs.length > 0) {
            for (const job of jobs) {
              const hostFromSrc = inferCompanyHostFromJobUrls(job.source_url, null);
              const hostFromApp = inferCompanyHostFromJobUrls(null, job.apply_url);
              finalDomain = hostFromSrc || hostFromApp || null;
              if (finalDomain) break;
            }
          }
        } catch {
          console.log(`ℹ️  Could not fetch job URLs for domain inference: ${company.name}`);
        }
      }

      if (finalDomain) {
        console.log(`🌐 Final domain for ${company.name}: ${finalDomain}`);
      }

      // Map AI response to database columns
      // IMPORTANT: Do NOT modify slug or name - they are managed by other pipelines
      const updatePayload: Partial<CompanyRow> = {
        // Only update content fields, never id, slug, or name
        industry: cleanValue(enriched.industry) ?? company.industry,
        headquarters: cleanValue(enriched.headquarters) ?? company.headquarters,
        team_size: cleanValue(enriched.team_size) ?? company.team_size,
        founded_year: enriched.founded_year ?? company.founded_year,
        remote_policy: cleanValue(enriched.remote_policy) ?? company.remote_policy,
        website_url: cleanValue(enriched.website_url) ?? company.website_url,
        linkedin_url: cleanValue(enriched.linkedin_url) ?? company.linkedin_url,
        description: cleanValue(enriched.description) ?? company.description,
        culture: cleanValue(enriched.culture) ?? company.culture,
        company_values: cleanValue(enriched.company_values) ?? company.company_values,
        benefits: cleanValue(enriched.benefits) ?? company.benefits,
        tagline: cleanValue(enriched.tagline) ?? company.tagline,
        enriched_at: new Date().toISOString(),
        // Only set domain if it's currently null and we have a valid finalDomain
        ...(finalDomain && !company.domain ? { domain: finalDomain } : {}),
      };

      // Update company in Supabase using id (primary key)
      // Never use upsert with conflict on slug - only update by id
      // @ts-ignore - Supabase type inference issue with Partial types
      let { error: updateError, data: updateData_response } = await supabase
        .from("companies")
        .update(updatePayload)
        .eq("id", company.id)
        .select(); // Select to verify update

      if (updateError) {
        const isDomainUniqueError =
          updateError.message?.includes("ux_companies_domain_unique") ||
          updateError.message?.includes("duplicate key value");

        // Kalau error karena domain unique constraint, retry tanpa field domain
        if (isDomainUniqueError && 'domain' in updatePayload) {
          console.warn(
            `⚠️  Duplicate domain "${updatePayload.domain}" for ${company.name} – retrying without domain`
          );

          const { domain, ...rest } = updatePayload;

          const retry = await supabase
            .from("companies")
            .update(rest)
            .eq("id", company.id)
            .select();

          updateError = retry.error;
          updateData_response = retry.data;
        }
      }

      if (updateError) {
        console.error(`❌ Failed to update company:`, {
          id: company.id,
          slug: company.slug,
          name: company.name,
          error: updateError.message,
        });
        errorCount++;
        continue; // Skip to next company instead of throwing
      }

      // Verify update was successful
      if (!updateData_response || updateData_response.length === 0) {
        console.error(
          `❌ Update succeeded but no data returned for ${company.name}`
        );
        errorCount++;
        continue;
      }

      // HARD QA GATE: Warn if web presence is still incomplete after enrichment
      if (updateData_response) {
        const updatedCompany = updateData_response[0];
        const hasValidDomain = updatedCompany.domain && updatedCompany.domain.trim() !== '';
        const hasValidWebsite = updatedCompany.website_url && updatedCompany.website_url.trim() !== '';

        if (!hasValidDomain || !hasValidWebsite) {
          console.warn(`⚠️  Web presence still incomplete for ${company.name}:`);
          if (!hasValidDomain) console.warn(`    - domain: still empty`);
          if (!hasValidWebsite) console.warn(`    - website_url: still empty`);
        }
      }

      console.log(`✅ Updated company: ${company.name}`);
      successCount++;

      // Save cost data to database
      if (costData) {
        try {
          await supabase.from("ai_usage_costs").insert({
            provider: usedProvider,
            model,
            input_tokens: costData.input,
            output_tokens: costData.output,
            total_tokens: costData.total,
            cost_usd: costData.cost,
            record_id: company.id,
            record_type: "company",
            script_name: "enrich-companies",
            used_fallback: usedFallback,
          });
        } catch (costError) {
          // Log but don't fail the enrichment if cost saving fails
          console.warn(`⚠️  Failed to save cost data for company ${company.id}:`, costError);
        }
      }

      // Determine the domain to use for logo fetching (finalDomain takes priority)
      const domainForLogo = finalDomain || company.domain;

      // Enrich logo if company has a valid domain and needs logo update
      // Check if we should fetch: current logo is empty or missing
      // Note: logo.dev pipeline has been removed, so we no longer check for logo.dev URLs
      const shouldFetchLogo = !company.logo_url || company.logo_url.trim() === '';
      const parsedDomainForLogo = domainForLogo ? parseHost(domainForLogo) : null;

      if (parsedDomainForLogo && shouldFetchLogo) {
        try {
          console.log(`🖼️  Fetching logo for ${company.name} (${parsedDomainForLogo})...`);
          const { url: logoUrl, source } = await getCompanyLogoUrl(parsedDomainForLogo, company.logo_url, company.name);

          if (logoUrl && shouldUpdateLogo(company.logo_url, logoUrl)) {
            const { error: logoUpdateError, data: logoUpdateData } = await supabase
              .from('companies')
              .update({ logo_url: logoUrl })
              .eq('id', company.id)
              .select('id, logo_url');

            if (logoUpdateError) {
              console.warn(
                `⚠️  Failed to update logo for ${company.name}: ${logoUpdateError.message}`
              );
            } else if (!logoUpdateData || logoUpdateData.length === 0) {
              console.warn(
                `⚠️  Logo update returned no rows for ${company.name} (id=${company.id})`
              );
            } else {
              console.log(
                `🖼️  Logo → ${company.name} | ${parsedDomainForLogo} | source: ${source} | ${logoUrl}`
              );
            }
          } else if (!logoUrl) {
            console.log(`🖼️  No logo found for ${company.name} (${parsedDomainForLogo})`);
          } else {
            // Logo found but shouldUpdateLogo returned false (e.g., preventing downgrade)
            const currentSource = getLogoSource(company.logo_url);
            console.log(`🖼️  skip(downgrade): ${company.name} | current=${currentSource} | new=${source}`);
          }
        } catch (logoError) {
          console.warn(`⚠️  Error fetching logo for ${company.name}:`, logoError instanceof Error ? logoError.message : logoError);
        }
      } else if (domainForLogo && !parsedDomainForLogo) {
        // Domain provided but blocked/invalid - debug log
        if (process.env.DEBUG) {
          console.log(`🔍 [${company.name}] Skipped logo fetch - blocked/invalid domain:`, {
            raw: domainForLogo,
            parsed: null,
            blocked: isBlockedHost(domainForLogo.toLowerCase()),
          });
        }
      }

      console.log(''); // Empty line for readability
    } catch (error) {
      console.error(`❌ Error enriching ${company.name}:`, error instanceof Error ? error.message : error);
      console.error("");
      errorCount++;
      // Continue to next company instead of stopping
    }
  }

  console.log(`\n✨ Batch enrichment complete!`);
  console.log(`   ✅ Successfully enriched: ${successCount}`);
  console.log(`   ❌ Errors: ${errorCount}\n`);

  const estCostUsd = estimateCost({ inTokens: batchInputTokens, outTokens: batchOutputTokens, provider });

  return {
    enrichedCount: batchEnrichedCount,
    skippedCount,
    rawCount,
    inputTokens: batchInputTokens,
    outputTokens: batchOutputTokens,
    totalTokens: batchInputTokens + batchOutputTokens,
    estCostUsd,
  };
}

export async function runEnrichCompanies(): Promise<EnrichCompaniesSummary> {
  const startedAt = Date.now();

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
  console.log(`⏳ Model: gpt-4o-mini | Batch size: ${BATCH_SIZE} | Max per run: ${MAX_COMPANIES_PER_RUN} | Mode: daily-lowcost\n`);

  // Main loop: process multiple batches
  let totalEnriched = 0;
  let totalSkipped = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalCostUsd = 0;
  let batchIndex = 0;

  while (true) {
    batchIndex++;

    const result = await runEnrichBatch(supabase, openai, BATCH_SIZE);

    totalEnriched += result.enrichedCount;
    totalSkipped += result.skippedCount;
    totalInputTokens += result.inputTokens;
    totalOutputTokens += result.outputTokens;
    totalCostUsd += result.estCostUsd;

    // If this batch didn't have anything to enrich, stop.
    if (result.enrichedCount === 0 && result.rawCount === 0) {
      console.log(`No more unenriched companies. Stopping after ${batchIndex} batch(es).`);
      break;
    }

    // Hard cap for one CLI run
    if (totalEnriched >= MAX_COMPANIES_PER_RUN) {
      console.log(
        `Reached MAX_COMPANIES_PER_RUN = ${MAX_COMPANIES_PER_RUN}. Stopping after ${batchIndex} batch(es).`
      );
      break;
    }

    // If we processed fewer than batchSize, we've likely exhausted the queue
    if (result.enrichedCount < BATCH_SIZE && result.rawCount < BATCH_SIZE) {
      console.log(`Processed remaining companies. Stopping after ${batchIndex} batch(es).`);
      break;
    }
  }

  const durationMs = Date.now() - startedAt;

  // Display final summary with comparison
  if (totalEnriched > 0) {
    const hybridConfig = getHybridConfig();
    
    console.log("\n==============================================");
    console.log(`🏁 Total enriched this run: ${totalEnriched}`);
    console.log(`🏁 Total skipped as decent: ${totalSkipped}`);
    console.log(`🏁 Input tokens: ${totalInputTokens}`);
    console.log(`🏁 Output tokens: ${totalOutputTokens}`);
    console.log(`💸 Total cost: ~$${totalCostUsd.toFixed(5)} USD`);
    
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
    const comparison = compareProviderCosts(totalInputTokens, totalOutputTokens, provider, otherProvider);
    
    if (comparison.savings !== 0) {
      const savingsSign = comparison.savings > 0 ? "saved" : "more expensive";
      const savingsAbs = Math.abs(comparison.savings);
      console.log(`\n📊 Cost Comparison (if using single provider):`);
      console.log(`   ${provider.toUpperCase()}: $${comparison.cost1.toFixed(5)}`);
      console.log(`   ${otherProvider.toUpperCase()}: $${comparison.cost2.toFixed(5)}`);
      console.log(`   💰 ${savingsSign}: $${savingsAbs.toFixed(5)} (${comparison.savingsPercentage}%)`);
    }
    
    console.log(`⏱️  Duration: ${durationMs}ms`);
    console.log("==============================================");

    // Save summary to Supabase (keep backward compatibility with openai_usage_logs)
    try {
      await supabase.from("openai_usage_logs").insert({
        model,
        total_input_tokens: totalInputTokens,
        total_output_tokens: totalOutputTokens,
        total_cost_usd: totalCostUsd.toFixed(5),
        enriched_count: totalEnriched,
        script_name: "enrich-companies",
      });
      console.log("🪣 Saved usage summary to Supabase ✅\n");
    } catch (error) {
      console.error("⚠️  Failed to save usage summary to Supabase:", error instanceof Error ? error.message : error);
    }
  } else {
    console.log("\n✅ No companies were enriched in this run.");
  }

  return {
    totalEnriched,
    totalSkipped,
    totalInputTokens,
    totalOutputTokens,
    totalEstimatedCostUsd: totalCostUsd,
    batches: batchIndex,
    durationMs,
  };
}

if (require.main === module) {
  runEnrichCompanies().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
