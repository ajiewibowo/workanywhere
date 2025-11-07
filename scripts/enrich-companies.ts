// Usage:
// 1. Set env: OPENAI_API_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2. Install OpenAI package: npm install openai
// 3. Run: npx tsx scripts/enrich-companies.ts
//    or add a script in package.json: "enrich:companies": "tsx scripts/enrich-companies.ts"
//
// Optimized for daily cron execution with cost optimization:
// - Uses gpt-4o-mini (~80% cost reduction)
// - Only enriches companies with missing critical fields
// - Maximum 10 enrichments per run
// - Idempotent: safe to run multiple times

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import OpenAI from "openai";
import { makeSlug } from "../lib/slug";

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

// Global usage tracking
let totalInput = 0;
let totalOutput = 0;
let totalCost = 0;
let enrichedCount = 0;
const model = "gpt-4o-mini";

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

interface Company {
  id: string;
  name: string;
  slug: string;
  website_url: string | null;
  industry: string | null;
  headquarters: string | null;
  team_size: string | null;
  founded_year: number | null;
  remote_policy: string | null;
  linkedin_url: string | null;
  description: string | null;
  culture: string | null;
  company_values: string | null;
  benefits: string | null;
  tagline: string | null;
  enriched_at: string | null;
  created_at: string | null;
}

/**
 * Check if a company's data is incomplete and needs enrichment.
 * Company is considered incomplete if:
 * - It hasn't been enriched recently (< 3 days ago)
 * - AND (Description is missing or too short (< 250 chars)
 * -     OR any core field is missing (industry, headquarters, founded_year, team_size))
 */
function isCompanyIncomplete(company: Company): boolean {
  // 1) Kalau sudah pernah di-enrich baru-baru ini, skip dulu
  if (company.enriched_at) {
    const enrichedTime = new Date(company.enriched_at).getTime();
    const daysAgo = (Date.now() - enrichedTime) / (1000 * 60 * 60 * 24);
    if (daysAgo < 3) {
      // Kurang dari 3 hari yang lalu → anggap cukup untuk sekarang
      return false;
    }
  }

  // 2) Cek kelengkapan field
  const desc = (company.description || "").trim();
  const descriptionTooShort = desc.length < 250; // terserah threshold, bisa 200–300

  const missingFields: string[] = [];

  const industry = (company.industry || "").trim();
  if (!industry || industry === "-" || industry.toLowerCase() === "unknown") {
    missingFields.push("industry");
  }

  const headquarters = (company.headquarters || "").trim();
  if (!headquarters || headquarters === "-" || headquarters.toLowerCase() === "unknown") {
    missingFields.push("headquarters");
  }

  const teamSize = (company.team_size || "").trim();
  if (!teamSize || teamSize === "-" || teamSize.toLowerCase() === "unknown") {
    missingFields.push("team_size");
  }

  const foundedYear = company.founded_year;
  if (!foundedYear) {
    missingFields.push("founded_year");
  }

  // Perusahaan dianggap incomplete kalau deskripsi terlalu pendek
  // ATAU ada field inti yang kosong
  const isIncomplete = descriptionTooShort || missingFields.length > 0;

  // Optional: simpan alasan di property sementara, buat logging
  (company as any).__missingFields = missingFields;
  (company as any).__descriptionTooShort = descriptionTooShort;

  return isIncomplete;
}

export async function runEnrichCompanies(): Promise<void> {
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

  // Fetch companies that need enrichment
  // First, fetch only columns that definitely exist
  let { data: companiesData, error } = await supabase
    .from("companies")
    .select("id, name, slug, website_url, remote_policy, description, enriched_at, created_at")
    .or("description.is.null,enriched_at.is.null")
    .order("created_at", { ascending: true })
    .limit(100); // Fetch max 100 for filtering

  if (error) {
    console.error("❌ Error fetching companies:", error.message);
    throw new Error(`Error fetching companies: ${error.message}`);
  }

  // Now try to fetch with enrichment columns to see if they exist
  const { data: companiesWithEnrichment, error: enrichmentError } = await supabase
    .from("companies")
    .select("id, name, slug, website_url, industry, headquarters, team_size, founded_year, remote_policy, linkedin_url, description, culture, company_values, benefits, tagline, enriched_at, created_at")
    .or("description.is.null,industry.is.null,headquarters.is.null,team_size.is.null,founded_year.is.null,enriched_at.is.null")
    .order("created_at", { ascending: true })
    .limit(100); // Fetch max 100 for filtering

  // Check if enrichment columns exist
  const hasEnrichmentColumns = !enrichmentError && companiesWithEnrichment;

  let companies: Company[];

  if (hasEnrichmentColumns) {
    // Enrichment columns exist, use the full data
    companies = companiesWithEnrichment as Company[];
  } else {
    console.warn("⚠️  Enrichment columns not found. Using basic columns only.");
    console.warn("💡 Run the migration: supabase-companies-enrichment-migration.sql");
    // Add null values for enrichment columns that don't exist
    companies = (companiesData || []).map(c => ({
      ...c,
      industry: null,
      headquarters: null,
      team_size: null,
      founded_year: null,
      linkedin_url: null,
      culture: null,
      company_values: null,
      benefits: null,
      tagline: null,
      enriched_at: c.enriched_at || null,
    } as Company));
  }

  if (!companies || companies.length === 0) {
    console.log("✅ No unenriched companies found in the database. All done.");
    return;
  }

  console.log(`📊 Raw unenriched companies fetched from DB: ${companies.length}`);

  // Filter companies that need enrichment using the helper function
  const companiesToEnrich = (companies ?? [])
    .filter((c): c is Company => isCompanyIncomplete(c as Company))
    .slice(0, 10); // Maximum 10 enrichments per run

  const skippedCount = companies.length - companiesToEnrich.length;

  if (companiesToEnrich.length === 0) {
    console.log("✨ All fetched companies already have sufficiently complete data.");
    if (skippedCount > 0) {
      console.log(`💾 Skipped ${skippedCount} records in this batch (no extra enrichment needed).`);
    }
    return;
  }

  console.log(`📊 Companies to enrich in this run: ${companiesToEnrich.length}`);
  if (skippedCount > 0) {
    console.log(`💾 Skipped ${skippedCount} records in this batch (already decent).`);
  }

  // Log detailed reasons why companies need enrichment
  if (companiesToEnrich.length > 0) {
    console.log("📊 Companies needing enrichment:");
    companiesToEnrich.forEach((c) => {
      const missing = (c as any).__missingFields as string[] | undefined;
      const short = (c as any).__descriptionTooShort;
      const reasons = [];
      if (short) reasons.push("short description");
      if (missing && missing.length > 0) {
        reasons.push(`missing ${missing.join(", ")}`);
      }

      console.log(
        `   - ${c.name} (${reasons.length > 0 ? reasons.join("; ") : "unknown reason"})`
      );
    });
  }
  
  // Estimate cost
  console.log(`💰 Estimated cost this run ≈ $0.01–$0.03 (based on ${companiesToEnrich.length} enrichments)\n`);

  // Enrich each company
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
  "tagline": string | null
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

      const enriched: EnrichedCompany = JSON.parse(content);

      // Generate slug from company name
      const companySlug = makeSlug(company.name);

      // Build update object using cleanValue to avoid overwriting with "Unknown" or "-"
      const updatedCompany: Record<string, any> = {
        slug: companySlug,
        remote_policy: cleanValue(enriched.remote_policy) ?? company.remote_policy,
        website_url: cleanValue(enriched.website_url) ?? company.website_url,
        description: cleanValue(enriched.description) ?? company.description,
      };

      // Only add enrichment columns if they exist
      if (hasEnrichmentColumns) {
        // Enrichment columns exist, safe to update
        // Use cleanValue to prevent overwriting with uninformative values
        updatedCompany.industry = cleanValue(enriched.industry) ?? company.industry;
        updatedCompany.headquarters = cleanValue(enriched.headquarters) ?? company.headquarters;
        updatedCompany.team_size = cleanValue(enriched.team_size) ?? company.team_size;
        updatedCompany.founded_year = enriched.founded_year ?? company.founded_year;
        updatedCompany.linkedin_url = cleanValue(enriched.linkedin_url) ?? company.linkedin_url;
        updatedCompany.culture = cleanValue(enriched.culture) ?? company.culture;
        updatedCompany.company_values = cleanValue(enriched.company_values) ?? company.company_values;
        updatedCompany.benefits = cleanValue(enriched.benefits) ?? company.benefits;
        updatedCompany.tagline = cleanValue(enriched.tagline) ?? company.tagline;
      }

      // Update company in Supabase with enriched_at timestamp
      const { error: updateError, data: updateData_response } = await supabase
        .from("companies")
        .update({
          ...updatedCompany,
          enriched_at: new Date().toISOString(),
        })
        .eq("id", company.id)
        .select(); // Select to verify update

      if (updateError) {
        console.error(`❌ Failed to update ${company.name}:`, updateError.message);
        errorCount++;
        continue; // Skip to next company instead of throwing
      }

      // Verify update was successful
      if (!updateData_response || updateData_response.length === 0) {
        console.error(`❌ Update succeeded but no data returned for ${company.name}`);
        errorCount++;
        continue;
      }

      console.log(`✅ Updated company: ${company.name}\n`);
      successCount++;
    } catch (error) {
      console.error(`❌ Error enriching ${company.name}:`, error instanceof Error ? error.message : error);
      console.error("");
      errorCount++;
      // Continue to next company instead of stopping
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
        script_name: "enrich-companies",
      });
      console.log("🪣 Saved usage summary to Supabase ✅\n");
    } catch (error) {
      console.error("⚠️  Failed to save usage summary to Supabase:", error instanceof Error ? error.message : error);
    }
  }
}

if (require.main === module) {
  runEnrichCompanies().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}

