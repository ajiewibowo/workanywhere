/**
 * fill-missing-web-presence.ts
 *
 * Script untuk mengisi companies yang masih kosong domain, website_url, dan logo_url
 *
 * GOAL:
 * - Ambil companies dengan domain IS NULL AND website_url IS NULL AND logo_url IS NULL
 * - Isi domain, website_url, logo_url dengan flow:
 *   1. AI first (primary)
 *   2. Kalau AI gagal/tidak yakin → deterministic fallback
 * - Langsung update Supabase + fetch logo pakai util yang sudah ada
 *
 * Usage:
 * npm run fill:web-presence
 *
 * QA Steps:
 * 1. Before run:
 *    SELECT COUNT(*) AS missing_all_web_presence
 *    FROM companies
 *    WHERE domain IS NULL AND website_url IS NULL AND logo_url IS NULL;
 *
 * 2. Run:
 *    npm run fill:web-presence
 *
 * 3. After run:
 *    - Re-run query di step 1, pastikan count berkurang drastis
 *    - Spot check beberapa company tricky seperti "Sahara AI", "Yobi AI", "Screenverse", dll.
 *    - Pastikan domain, website_url, logo_url keisi
 *    - Pastikan script tidak mengubah company yang sudah punya domain/website/logo
 */

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import { getCompanyLogoUrl, shouldUpdateLogo, getLogoSource } from "../lib/media/logo";
import { parseHost } from "../lib/utils/domain";
import { estimateCost } from "../lib/ai/cost";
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
const BATCH_SIZE = 10;
const MAX_COMPANIES_PER_RUN = 200;

// Company row type (minimal fields needed)
type CompanyRow = {
  id: string;
  name: string | null;
  domain: string | null;
  website_url: string | null;
  logo_url: string | null;
  enriched_at: string | null;
};

/**
 * Fetch companies with missing web presence (domain, website_url, logo_url all NULL)
 */
async function fetchCompaniesBatch(supabase: any, limit: number): Promise<CompanyRow[]> {
  const { data, error } = await supabase
    .from("companies")
    .select(`
      id,
      name,
      domain,
      website_url,
      logo_url,
      enriched_at
    `)
    .is("domain", null)
    .is("website_url", null)
    .is("logo_url", null)
    .order("created_at", { ascending: true })
    .limit(limit);

  if (error) throw new Error(`Error fetching companies: ${error.message}`);

  return (data ?? []) as CompanyRow[];
}

/**
 * Build AI prompt for web presence inference
 */
function buildWebPresencePrompt(company: CompanyRow): string {
  const name = company.name ?? "(unknown name)";

  return `
You are helping enrich a company database for a remote job board.

Given ONLY the company name:

- Name: ${name}

Your task:

1) Infer the MOST LIKELY official website and root domain for this company.
2) If the name is generic or ambiguous, still try to guess the best candidate, but mark confidence low.
3) If the company looks like a local business, SaaS, startup, or tech company, prefer .com / .ai / .io domains.
4) If you are not sure at all, you can return null values but mark needs_manual_review = true.

Return JSON ONLY in this exact shape:

{
  "domain": string | null,
  "website_url": string | null,
  "linkedin_url": string | null,
  "confidence": number,
  "is_recruiting_agency": boolean,
  "needs_manual_review": boolean,
  "notes": string | null
}

Rules:
- "domain" must be just the host, like "tavily.com" or "sahara.ai" (NO protocol).
- "website_url" must be a full URL like "https://tavily.com".
- If you are reasonably confident, confidence should be >= 0.5.
- If you are guessing but not sure, use confidence between 0.2 and 0.49.
- If you really cannot infer a domain, set domain and website_url to null, and needs_manual_review = true.
  `.trim();
}

/**
 * AI response type for web presence inference
 */
type WebPresenceAIResult = {
  domain: string | null;
  website_url: string | null;
  linkedin_url: string | null;
  confidence: number;
  is_recruiting_agency: boolean;
  needs_manual_review: boolean;
  notes: string | null;
};

/**
 * Call AI to infer web presence (domain, website_url) using hybrid provider
 */
async function inferWebPresenceViaAI(
  company: CompanyRow
): Promise<{
  result: WebPresenceAIResult | null;
  provider: AIProvider | null;
  usedFallback: boolean;
  usageTokens: { inTokens: number; outTokens: number; totalTokens: number } | null;
}> {
  const hybridConfig = getHybridConfig();
  let usedProvider: AIProvider | null = null;
  let usedFallback = false;
  let usageTokens: { inTokens: number; outTokens: number; totalTokens: number } | null = null;

  const prompt = buildWebPresencePrompt(company);

  try {
    if (hybridConfig.enabled) {
      const { provider: primaryProvider } = selectHybridProvider();
      const alternateProvider = getAlternateProvider(primaryProvider);

      try {
        const primaryKey = getProviderApiKey(primaryProvider);
        if (!primaryKey) throw new Error(`Missing API key for ${primaryProvider}`);

        const client = createClientFromEnv(primaryProvider);
        const model = getModelForUseCase("enrichment", primaryProvider);

        const response = await (client as any).chat.completions.create({
          model,
          messages: [
            {
              role: "system",
              content: "You are a helpful assistant that returns only valid JSON without any additional text or formatting."
            },
            {
              role: "user",
              content: prompt
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.4,
        });

        usedProvider = primaryProvider;
        const usage = response.usage;
        if (usage) {
          usageTokens = {
            inTokens: usage.prompt_tokens || 0,
            outTokens: usage.completion_tokens || 0,
            totalTokens: usage.total_tokens || 0,
          };
        }

        const content = response.choices[0]?.message?.content;
        if (!content) return { result: null, provider: usedProvider, usedFallback, usageTokens };

        const parsed = JSON.parse(content) as WebPresenceAIResult;
        return { result: parsed, provider: usedProvider, usedFallback, usageTokens };
      } catch (primaryError: any) {
        const alternateKey = getProviderApiKey(alternateProvider);
        if (!alternateKey) throw new Error(`Both providers failed. Primary: ${primaryError?.message}. Fallback key missing`);

        const client = createClientFromEnv(alternateProvider);
        const model = getModelForUseCase("enrichment", alternateProvider);

        const response = await (client as any).chat.completions.create({
          model,
          messages: [
            {
              role: "system",
              content: "You are a helpful assistant that returns only valid JSON without any additional text or formatting."
            },
            {
              role: "user",
              content: prompt
            },
          ],
          response_format: { type: "json_object" },
          temperature: 0.4,
        });

        usedProvider = alternateProvider;
        usedFallback = true;

        const usage = response.usage;
        if (usage) {
          usageTokens = {
            inTokens: usage.prompt_tokens || 0,
            outTokens: usage.completion_tokens || 0,
            totalTokens: usage.total_tokens || 0,
          };
        }

        const content = response.choices[0]?.message?.content;
        if (!content) return { result: null, provider: usedProvider, usedFallback, usageTokens };

        const parsed = JSON.parse(content) as WebPresenceAIResult;
        return { result: parsed, provider: usedProvider, usedFallback, usageTokens };
      }
    } else {
      const provider = getDefaultProvider();
      const client = createClientFromEnv(provider);
      const model = getModelForUseCase("enrichment", provider);

      const response = await (client as any).chat.completions.create({
        model,
        messages: [
          {
            role: "system",
            content: "You are a helpful assistant that returns only valid JSON without any additional text or formatting."
          },
          {
            role: "user",
            content: prompt
          },
        ],
        response_format: { type: "json_object" },
        temperature: 0.4,
      });

      usedProvider = provider;

      const usage = response.usage;
      if (usage) {
        usageTokens = {
          inTokens: usage.prompt_tokens || 0,
          outTokens: usage.completion_tokens || 0,
          totalTokens: usage.total_tokens || 0,
        };
      }

      const content = response.choices[0]?.message?.content;
      if (!content) return { result: null, provider: usedProvider, usedFallback, usageTokens };

      const parsed = JSON.parse(content) as WebPresenceAIResult;
      return { result: parsed, provider: usedProvider, usedFallback, usageTokens };
    }
  } catch (err) {
    console.warn(`⚠️ AI web presence inference failed for ${company.name}:`, err);
    return { result: null, provider: usedProvider, usedFallback, usageTokens };
  }
}

/**
 * Normalize company name for domain generation
 * Remove parentheses, stop words, and special characters
 */
function normalizeNameForDomain(name: string): string {
  // Remove content within parentheses
  const withoutParen = name.replace(/\([^)]*\)/g, " ");
  const lowered = withoutParen.toLowerCase();

  const stopWords = [
    "inc", "inc.", "llc", "l.l.c", "corp", "corporation", "ltd", "ltd.",
    "limited", "group", "labs", "lab", "sa", "s.a", "spain", "gmbh",
    "company", "co.", "co", "s.a.", "srl", "s.r.l", "ag"
  ];

  const tokens = lowered
    .split(/[^a-z0-9]+/i)
    .map(t => t.trim())
    .filter(t => t.length > 0 && !stopWords.includes(t));

  return tokens.join("");
}

/**
 * Deterministic guess for domain and website_url based on company name
 */
type DeterministicGuess = {
  domain: string | null;
  website_url: string | null;
};

function deterministicGuessDomain(company: CompanyRow): DeterministicGuess {
  if (!company.name) return { domain: null, website_url: null };

  const raw = company.name.trim();
  const base = normalizeNameForDomain(raw);

  if (!base) return { domain: null, website_url: null };

  const lowerName = raw.toLowerCase();

  const candidates: string[] = [];

  // Prioritize based on name patterns
  if (lowerName.includes(" ai")) {
    candidates.push(`${base}.ai`);
    candidates.push(`${base}.com`);
  } else {
    candidates.push(`${base}.com`);
    candidates.push(`${base}.io`);
    candidates.push(`${base}.ai`);
  }

  const domain = candidates[0] ?? null;
  if (!domain) return { domain: null, website_url: null };

  const website_url = `https://${domain}`;
  return { domain, website_url };
}

/**
 * Resolved web presence result combining AI + deterministic fallback
 */
type WebPresenceResolved = {
  finalDomain: string | null;
  finalWebsiteUrl: string | null;
  finalLinkedinUrl: string | null;
  resolutionStrategy: "ai" | "deterministic" | "none";
  aiMeta: {
    provider: AIProvider | null;
    usedFallback: boolean;
    confidence: number | null;
  };
  tokens: { inTokens: number; outTokens: number; totalTokens: number } | null;
};

/**
 * Resolve web presence for a company using AI-first + deterministic fallback
 */
async function resolveWebPresenceForCompany(company: CompanyRow): Promise<WebPresenceResolved> {
  console.log(`\n🔍 Resolving web presence for: ${company.name} (${company.id})`);

  // 1) Try AI first
  const ai = await inferWebPresenceViaAI(company);
  let finalDomain: string | null = null;
  let finalWebsiteUrl: string | null = null;
  let finalLinkedinUrl: string | null = null;
  let resolutionStrategy: "ai" | "deterministic" | "none" = "none";
  let confidence: number | null = null;

  if (ai.result) {
    const r = ai.result;
    confidence = typeof r.confidence === "number" ? r.confidence : null;

    const aiDomain = r.domain?.trim() || null;
    const aiWebsite = r.website_url?.trim() || null;

    const parsedFromDomain = aiDomain ? parseHost(aiDomain) : null;
    const parsedFromWebsite = aiWebsite ? parseHost(aiWebsite) : null;

    const chosenDomain = parsedFromDomain || parsedFromWebsite;

    if (chosenDomain && confidence !== null && confidence >= 0.45 && !r.is_recruiting_agency && !r.needs_manual_review) {
      finalDomain = chosenDomain;
      finalWebsiteUrl = aiWebsite || `https://${chosenDomain}`;
      finalLinkedinUrl = r.linkedin_url || null;
      resolutionStrategy = "ai";

      console.log(`🌐 AI domain guess accepted for ${company.name}: ${finalDomain} (confidence=${confidence})`);
    } else {
      console.log(`⚠️ AI guess not trusted for ${company.name} (confidence=${confidence}, domain=${r.domain}, needs_manual_review=${r.needs_manual_review})`);
    }
  }

  // 2) If AI failed or not confident enough → deterministic fallback
  if (!finalDomain || !finalWebsiteUrl) {
    const det = deterministicGuessDomain(company);

    if (det.domain && det.website_url) {
      finalDomain = det.domain;
      finalWebsiteUrl = det.website_url;
      resolutionStrategy = "deterministic";

      console.log(`🧮 Deterministic guess used for ${company.name}: ${finalDomain}`);
    }
  }

  if (!finalDomain || !finalWebsiteUrl) {
    console.log(`❌ Could not resolve web presence for ${company.name} – marking as unresolved`);
  }

  return {
    finalDomain,
    finalWebsiteUrl,
    finalLinkedinUrl,
    resolutionStrategy,
    aiMeta: {
      provider: ai.provider,
      usedFallback: ai.usedFallback,
      confidence,
    },
    tokens: ai.usageTokens,
  };
}

/**
 * Apply web presence update to Supabase + fetch logo
 */
async function applyWebPresenceUpdate(
  supabase: any,
  company: CompanyRow,
  resolved: WebPresenceResolved
): Promise<void> {
  const { finalDomain, finalWebsiteUrl, finalLinkedinUrl, resolutionStrategy } = resolved;

  if (!finalDomain || !finalWebsiteUrl) {
    // Don't update if no domain/website resolved
    return;
  }

  const updatePayload: any = {
    domain: finalDomain,
    website_url: finalWebsiteUrl,
    enriched_at: new Date().toISOString(),
  };

  // Only add linkedin_url if available
  if (finalLinkedinUrl) {
    updatePayload.linkedin_url = finalLinkedinUrl;
  }

  const { data: updatedRows, error } = await supabase
    .from("companies")
    .update(updatePayload)
    .eq("id", company.id)
    .select("id, name, domain, website_url, logo_url");

  if (error) {
    console.error(`❌ Failed to update web presence for ${company.name}:`, error.message);
    return;
  }

  const updated = updatedRows?.[0];
  if (!updated) {
    console.warn(`⚠️ Update returned no rows for ${company.name}`);
    return;
  }

  console.log(`✅ Web presence updated (${resolutionStrategy}) for ${company.name}: ${updated.domain} | ${updated.website_url}`);

  // Logo fetching
  const domainForLogo = updated.domain;
  const currentLogo = updated.logo_url as string | null;

  if (!domainForLogo) return;

  const parsedDomain = parseHost(domainForLogo);
  if (!parsedDomain) {
    console.warn(`⚠️ Parsed domain invalid for logo fetch: ${company.name} | raw=${domainForLogo}`);
    return;
  }

  if (!currentLogo || currentLogo.trim() === "") {
    try {
      console.log(`🖼️  Fetching logo for ${company.name} (${parsedDomain})...`);
      const { url: logoUrl, source } = await getCompanyLogoUrl(parsedDomain, currentLogo, company.name);

      if (logoUrl && shouldUpdateLogo(currentLogo, logoUrl)) {
        const { error: logoError, data: logoData } = await supabase
          .from("companies")
          .update({ logo_url: logoUrl })
          .eq("id", company.id)
          .select("id, logo_url");

        if (logoError) {
          console.warn(`⚠️ Failed to update logo for ${company.name}: ${logoError.message}`);
        } else if (!logoData || logoData.length === 0) {
          console.warn(`⚠️ Logo update returned no rows for ${company.name}`);
        } else {
          console.log(`🖼️  Logo → ${company.name} | ${parsedDomain} | source: ${source} | ${logoUrl}`);
        }
      } else if (!logoUrl) {
        console.log(`🖼️  No logo found for ${company.name} (${parsedDomain})`);
      } else {
        const currentSource = getLogoSource(currentLogo);
        console.log(`🖼️  skip(downgrade): ${company.name} | current=${currentSource} | new=${logoUrl}`);
      }
    } catch (err) {
      console.warn(`⚠️ Error fetching logo for ${company.name}:`, err);
    }
  }
}

/**
 * Main function: Fill missing web presence for companies
 */
export async function runFillMissingWebPresence() {
  const startedAt = Date.now();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required env: ${missing.join(", ")}`);
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  console.log(`⏳ fill-missing-web-presence.ts | Batch size=${BATCH_SIZE} | Max per run=${MAX_COMPANIES_PER_RUN}`);

  let totalProcessed = 0;
  let totalResolved = 0;
  let totalAiTokensIn = 0;
  let totalAiTokensOut = 0;

  let batchIndex = 0;

  while (true) {
    batchIndex++;
    const companies = await fetchCompaniesBatch(supabase, BATCH_SIZE);

    if (!companies.length) {
      console.log(`No more companies with domain+website+logo NULL. Stopping after ${batchIndex} batch(es).`);
      break;
    }

    console.log(`\n📊 Batch ${batchIndex}: fetched ${companies.length} companies with missing web presence`);

    for (const company of companies) {
      totalProcessed++;

      const resolved = await resolveWebPresenceForCompany(company);
      if (resolved.tokens) {
        totalAiTokensIn += resolved.tokens.inTokens;
        totalAiTokensOut += resolved.tokens.outTokens;
      }

      if (resolved.finalDomain && resolved.finalWebsiteUrl) {
        totalResolved++;
        await applyWebPresenceUpdate(supabase, company, resolved);
      }

      if (totalProcessed >= MAX_COMPANIES_PER_RUN) {
        console.log(`Reached MAX_COMPANIES_PER_RUN=${MAX_COMPANIES_PER_RUN}. Stopping.`);
        break;
      }
    }

    if (totalProcessed >= MAX_COMPANIES_PER_RUN) {
      break;
    }

    // If last batch has fewer items than BATCH_SIZE, queue is likely exhausted
    if (companies.length < BATCH_SIZE) {
      console.log(`Processed last partial batch. Stopping after ${batchIndex} batch(es).`);
      break;
    }
  }

  const durationMs = Date.now() - startedAt;
  const provider = getDefaultProvider();
  const estimatedCostUsd = estimateCost({
    provider,
    inTokens: totalAiTokensIn,
    outTokens: totalAiTokensOut,
  });

  console.log(`\n==============================================`);
  console.log(`🏁 Total companies processed: ${totalProcessed}`);
  console.log(`🏁 Total companies resolved: ${totalResolved}`);
  console.log(`🏁 AI input tokens: ${totalAiTokensIn}`);
  console.log(`🏁 AI output tokens: ${totalAiTokensOut}`);
  console.log(`💸 Estimated cost: ~$${estimatedCostUsd.toFixed(5)} USD (provider=${provider.toUpperCase()})`);
  console.log(`⏱️ Duration: ${durationMs}ms`);
  console.log(`==============================================\n`);

  try {
    if (totalProcessed > 0 && (totalAiTokensIn + totalAiTokensOut) > 0) {
      await supabase.from("openai_usage_logs").insert({
        model: getModelForUseCase("enrichment", getDefaultProvider()),
        total_input_tokens: totalAiTokensIn,
        total_output_tokens: totalAiTokensOut,
        total_cost_usd: estimatedCostUsd.toFixed(5),
        enriched_count: totalResolved,
        script_name: "fill-missing-web-presence",
      });
      console.log("🪣 Saved usage summary to Supabase ✅");
    }
  } catch (err) {
    console.warn("⚠️ Failed to save usage summary:", err);
  }
}

if (require.main === module) {
  runFillMissingWebPresence().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
