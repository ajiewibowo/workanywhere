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
import { getCompanyLogoUrl, shouldUpdateLogo, isLogoDevUrl, getLogoSource } from "@/lib/media/logo";
import { inferCompanyHostFromJobUrls, parseHost, normalizeHost, isBlockedHost, inferHostFromName } from "@/lib/utils/domain";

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

const model = "gpt-4o-mini";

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
  // If already enriched, never enrich again
  if (company.enriched_at) return false;

  // Only check important fields for enrichment
  // Treat empty strings as unenriched
  const hasDescription = company.description && company.description.trim().length >= MIN_LEN;
  const hasIndustry = company.industry && company.industry.trim().length > 0;
  const hasRemotePolicy = company.remote_policy && company.remote_policy.trim().length > 0;

  return !hasDescription || !hasIndustry || !hasRemotePolicy;
}

async function runEnrichBatch(
  supabase: any,
  openai: OpenAI,
  batchSize: number
): Promise<EnrichBatchResult> {
  // Fetch companies that need enrichment
  // First filter: only companies that haven't been enriched yet (enriched_at IS NULL)
  // Second filter: among unenriched companies, only those missing important fields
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
    .or("industry.is.null,industry.eq.\"\",remote_policy.is.null,remote_policy.eq.\"\",description.is.null,description.eq.\"\"")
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

        batchInputTokens += input;
        batchOutputTokens += output;
        batchEnrichedCount++;

        const cost = ((input * priceIn) + (output * priceOut)) / 1000;

        console.log(`📊 Tokens → in: ${input}, out: ${output}, total: ${total}`);
        console.log(`💰 Est. cost: ~$${cost.toFixed(5)} USD`);
        console.log("─────────────────────────────");
      }

      // Parse response
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No content in OpenAI response");
      }

      const enriched: EnrichedCompany = JSON.parse(content);

      // Infer domain if missing: try linkedin_url, careers_url, website_url, then company name, then job URLs
      let inferredDomain: string | null = null;
      if (!company.domain) {
        // Try company URLs first (in priority order) - use parseHost for eTLD+1 extraction
        const candidates = [
          { name: 'linkedin_url', url: company.linkedin_url },
          { name: 'careers_url', url: company.careers_url },
          { name: 'website_url', url: company.website_url },
        ];

        for (const candidate of candidates) {
          if (candidate.url) {
            const parsed = parseHost(candidate.url);
            const blocked = parsed ? false : (candidate.url ? isBlockedHost(candidate.url.toLowerCase()) : false);

            // Debug logging
            if (process.env.DEBUG) {
              console.log(`🔍 [${company.name}] ${candidate.name}:`, {
                raw: candidate.url,
                parsed,
                blocked,
              });
            }

            if (parsed) {
              inferredDomain = parsed;
              break;
            }
          }
        }

        // If still no domain, try to infer from company name
        if (!inferredDomain && company.name) {
          const fromName = inferHostFromName(company.name);
          if (fromName) {
            inferredDomain = fromName;
            if (process.env.DEBUG) {
              console.log(`🔍 [${company.name}] Inferred from name: ${fromName}`);
            }
          }
        }

        // If still no domain, try to fetch from job URLs
        if (!inferredDomain) {
          try {
            // Fetch job URLs for this company
            const { data: jobs } = await supabase
              .from("jobs")
              .select("source_url, apply_url")
              .eq("company_id", company.id)
              .limit(5); // Limit to avoid too many queries

            if (jobs && jobs.length > 0) {
              // Try each job URL
              for (const job of jobs) {
                const hostFromSrc = inferCompanyHostFromJobUrls(job.source_url, null);
                const hostFromApp = inferCompanyHostFromJobUrls(null, job.apply_url);
                inferredDomain = hostFromSrc || hostFromApp || null;
                if (inferredDomain) break;
              }
            }
          } catch (jobUrlError) {
            // Silently fail - domain inference from job URLs is optional
            console.log(`ℹ️  Could not fetch job URLs for domain inference: ${company.name}`);
          }
        }

        if (inferredDomain) {
          console.log(`🌐 Inferred domain for ${company.name}: ${inferredDomain}`);
        }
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
        description: cleanValue(enriched.description) ?? company.description,
        culture: cleanValue(enriched.culture) ?? company.culture,
        company_values: cleanValue(enriched.company_values) ?? company.company_values,
        benefits: cleanValue(enriched.benefits) ?? company.benefits,
        tagline: cleanValue(enriched.tagline) ?? company.tagline,
        enriched_at: new Date().toISOString(),
        // Only set domain if it's currently null and we inferred a valid domain
        ...(inferredDomain && !company.domain ? { domain: inferredDomain } : {}),
      };

      // Update company in Supabase using id (primary key)
      // Never use upsert with conflict on slug - only update by id
      // @ts-ignore - Supabase type inference issue with Partial types
      const { error: updateError, data: updateData_response } = await supabase
        .from("companies")
        .update(updatePayload)
        .eq("id", company.id)
        .select(); // Select to verify update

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
        console.error(`❌ Update succeeded but no data returned for ${company.name}`);
        errorCount++;
        continue;
      }

      console.log(`✅ Updated company: ${company.name}`);
      successCount++;

      // Determine the domain to use for logo fetching (existing or newly inferred)
      const domainForLogo = updatePayload.domain || company.domain;

      // Enrich logo if company has a valid domain and needs logo update
      // Only call logo.dev if parseHost returns a valid domain (not blocked)
      // Check if we should fetch: current logo is empty or not from logo.dev
      const shouldFetchLogo = !company.logo_url || company.logo_url.trim() === '' || !isLogoDevUrl(company.logo_url);
      const parsedDomainForLogo = domainForLogo ? parseHost(domainForLogo) : null;

      if (parsedDomainForLogo && shouldFetchLogo) {
        try {
          console.log(`🖼️  Fetching logo for ${company.name} (${parsedDomainForLogo})...`);
          const { url: logoUrl, source } = await getCompanyLogoUrl(parsedDomainForLogo, company.logo_url, company.name);

          if (logoUrl && shouldUpdateLogo(company.logo_url, logoUrl)) {
            const { error: logoUpdateError } = await supabase
              .from('companies')
              .update({ logo_url: logoUrl })
              .eq('id', company.id)
              .neq('logo_url', logoUrl); // Idempotent: only update if different

            if (logoUpdateError) {
              console.warn(`⚠️  Failed to update logo for ${company.name}: ${logoUpdateError.message}`);
            } else {
              console.log(`🖼️  Logo → ${company.name} | ${parsedDomainForLogo} | source: ${source} | ${logoUrl}`);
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

  const priceIn = model.includes("mini") ? 0.00015 : 0.005;
  const priceOut = model.includes("mini") ? 0.0006 : 0.015;
  const estCostUsd = ((batchInputTokens * priceIn) + (batchOutputTokens * priceOut)) / 1000;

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

  // Display final summary
  if (totalEnriched > 0) {
    console.log("\n==============================================");
    console.log(`🏁 Total enriched this run: ${totalEnriched}`);
    console.log(`🏁 Total skipped as decent: ${totalSkipped}`);
    console.log(`🏁 Input tokens: ${totalInputTokens}`);
    console.log(`🏁 Output tokens: ${totalOutputTokens}`);
    console.log(`💸 Total estimated cost: ~$${totalCostUsd.toFixed(4)} USD`);
    console.log(`⏱️  Duration: ${durationMs}ms`);
    console.log("==============================================");

    // Save summary to Supabase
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
