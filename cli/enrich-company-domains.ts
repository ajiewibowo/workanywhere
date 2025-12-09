// Usage:
// 1. Set env: LOGODEV_SECRET_KEY, NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2. Run: npx tsx scripts/enrich-company-domains.ts
//    or via package.json: "enrich:company-domains": "tsx scripts/enrich-company-domains.ts"
//
// Optimized for quota management:
// - Processes companies in small batches (default: 50)
// - Only enriches companies where domain is null
// - Skips companies marked as 'not_found' to avoid retrying
// - Idempotent: safe to run multiple times

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const logoDevSecret = process.env.LOGODEV_SECRET_KEY;

// Supabase client will be initialized in runEnrichCompanyDomains()

const BATCH_SIZE = 50;

interface Company {
  id: string;
  name: string;
  slug: string;
  domain: string | null;
  domain_enrichment_status: string | null;
  domain_enriched_at: string | null;
}

/**
 * Check if a domain is already assigned to another company.
 * Returns the company data if found, null otherwise.
 */
async function findCompanyByDomain(
  supabase: any,
  domain: string
): Promise<{ id: string; name: string } | null> {
  const { data, error } = await supabase
    .from("companies")
    .select("id, name")
    .eq("domain", domain)
    .limit(1)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    // PGRST116 = no rows found in PostgREST
    console.error(`⚠️ Error checking existing domain "${domain}":`, error);
  }

  return data ?? null;
}

/**
 * Search for a company domain using Logo.dev Search API.
 * Returns the best matching domain or null if not found.
 * Throws an error for network/API failures (to distinguish from "not found").
 */
async function searchDomainForCompanyName(name: string, logoDevSecret: string): Promise<string | null> {
  const trimmed = name?.trim();
  if (!trimmed) return null;

  const url = `https://api.logo.dev/search?q=${encodeURIComponent(trimmed)}`;

  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        Authorization: `Bearer ${logoDevSecret}`,
        Accept: "application/json",
      },
    });
  } catch (err) {
    console.error("⚠️ Network error calling Logo.dev for:", name, err);
    throw new Error("NETWORK_ERROR");
  }

  if (!res.ok) {
    const bodyText = await res.text().catch(() => "");
    console.error(
      `⚠️ Logo.dev search error: ${res.status} ${res.statusText} for "${name}"`,
      bodyText ? `\n   Response: ${bodyText}` : ""
    );
    throw new Error("API_ERROR");
  }

  let json: any;
  try {
    json = await res.json();
  } catch (err) {
    console.error("⚠️ Failed to parse Logo.dev JSON for:", name, err);
    throw new Error("PARSE_ERROR");
  }

  if (!Array.isArray(json) || json.length === 0) {
    return null;
  }

  // According to docs, results look like:
  // [{ "name": "sweetgreen", "domain": "sweetgreen.com" }, ...]
  const candidates = json;

  const pickDomain = (obj: any): string | null => {
    const raw =
      (obj && (obj.domain || obj.primary_domain || obj.website)) ?? "";
    const lower = String(raw).toLowerCase().trim();
    if (!lower || !lower.includes(".") || lower.includes(" ")) return null;
    return lower;
  };

  for (const c of candidates) {
    const domain = pickDomain(c);
    if (domain) return domain;
  }

  return null;
}

export async function runEnrichCompanyDomains(): Promise<void> {
  const start = Date.now();

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const logoDevSecret = process.env.LOGODEV_SECRET_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL');
    if (!serviceKey) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  if (!logoDevSecret) {
    throw new Error('Missing LOGODEV_SECRET_KEY for Logo.dev Search API');
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  console.log(
    `⏳ Enriching company domains using Logo.dev Search API...\n`
  );
  console.log(`📊 Batch size: ${BATCH_SIZE}\n`);

  // Fetch companies that need domain enrichment
  // Exclude companies already marked as 'not_found' to avoid retrying
  const { data: companies, error } = await supabase
    .from("companies")
    .select("id, name, slug, domain, domain_enrichment_status, domain_enriched_at")
    .is("domain", null)
    .or("domain_enrichment_status.is.null,domain_enrichment_status.eq.error")
    .order("id", { ascending: true })
    .limit(BATCH_SIZE);

  if (error) {
    console.error("❌ Error fetching companies:", error.message);
    throw new Error(`Error fetching companies: ${error.message}`);
  }

  if (!companies || companies.length === 0) {
    console.log("✨ No companies needing domain enrichment. Exiting.");
    return;
  }

  console.log(`📊 Found ${companies.length} companies needing domain enrichment\n`);

  // Track statistics
  let enrichedCount = 0;
  let noMatchCount = 0;
  let conflictCount = 0;
  let updateErrorCount = 0;
  let skippedCount = 0;
  let errorCount = 0;

  // Process each company
  for (const company of companies) {
    const name = company.name?.trim();
    if (!name) {
      console.log(
        `⚠️ Skipping company with ID ${company.id} due to missing name.`
      );
      skippedCount++;
      continue;
    }

    console.log(`🔍 Enriching domain for: ${name} (slug: ${company.slug})`);

    let suggestedDomainRaw: string | null = null;

    try {
      suggestedDomainRaw = await searchDomainForCompanyName(company.name, logoDevSecret);
    } catch (err) {
      // Network/API error occurred
      errorCount++;
      console.error(`❌ Error calling Logo.dev for "${name}":`, err);

      // Mark as error so it can be retried later
      const { error: errorUpdateError } = await supabase
        .from("companies")
        .update({
          domain_enrichment_status: "error",
          domain_enriched_at: new Date().toISOString(),
        })
        .eq("id", company.id);

      if (errorUpdateError) {
        console.error(
          `❌ Error marking error status for "${name}":`,
          errorUpdateError.message
        );
        updateErrorCount++;
      } else {
        console.log(`⚠️ Marked "${name}" as error (will retry later)\n`);
      }
      continue;
    }

    const suggestedDomain = suggestedDomainRaw?.toLowerCase().trim();

    if (!suggestedDomain) {
      // No domain found (but API call succeeded)
      console.warn(`⚠️ No domain found for "${name}"\n`);
      noMatchCount++;

      // Mark as not_found so we don't retry
      const { error: nfError } = await supabase
        .from("companies")
        .update({
          domain_enrichment_status: "not_found",
          domain_enriched_at: new Date().toISOString(),
        })
        .eq("id", company.id);

      if (nfError) {
        console.error(
          `❌ Error marking not_found for "${name}":`,
          nfError.message
        );
        updateErrorCount++;
      }
      continue;
    }

    // 1) Check if company already has this exact domain → SKIP
    if (company.domain && company.domain.toLowerCase().trim() === suggestedDomain) {
      console.log(
        `⏭️  Skip update for "${name}", domain already set (${company.domain})\n`
      );
      skippedCount++;
      continue;
    }

    // 2) Check if another company already uses this domain → CONFLICT
    const existing = await findCompanyByDomain(supabase, suggestedDomain);
    if (existing && existing.id !== company.id) {
      console.log(
        `⚠️ Conflict: "${name}" → ${suggestedDomain} already used by "${existing.name}". Marking as conflict.\n`
      );
      conflictCount++;

      // Mark as conflict without updating the domain field
      const { error: conflictError } = await supabase
        .from("companies")
        .update({
          domain_enrichment_status: "conflict",
          domain_enriched_at: new Date().toISOString(),
        })
        .eq("id", company.id);

      if (conflictError) {
        console.error(
          `❌ Error marking conflict for "${name}":`,
          conflictError.message
        );
        updateErrorCount++;
      }
      continue;
    }

    // 3) Safe to update domain
    const { error: updateError } = await supabase
      .from("companies")
      .update({
        domain: suggestedDomain,
        domain_enrichment_status: "success",
        domain_enriched_at: new Date().toISOString(),
      })
      .eq("id", company.id);

    if (updateError) {
      console.error(
        `❌ Error updating domain for "${name}":`,
        updateError.message
      );
      console.error("");
      updateErrorCount++;
      continue;
    }

    console.log(`✅ Set domain for "${name}" → ${suggestedDomain}\n`);
    enrichedCount++;
  }

  const durationSec = (Date.now() - start) / 1000;

  // Print summary
  console.log("────────────────────────────────");
  console.log("📊 Domain enrichment summary:");
  console.log(`   • Companies processed: ${companies.length}`);
  console.log(`   • Domains set: ${enrichedCount}`);
  console.log(`   • No match (marked as not_found): ${noMatchCount}`);
  if (conflictCount > 0) {
    console.log(`   • Conflicts (domain already used): ${conflictCount}`);
  }
  if (errorCount > 0) {
    console.log(`   • API/Network errors (marked as error): ${errorCount}`);
  }
  console.log(`   • Update errors: ${updateErrorCount}`);
  if (skippedCount > 0) {
    console.log(`   • Skipped (already set or missing name): ${skippedCount}`);
  }
  console.log(`   • Duration: ${durationSec.toFixed(2)}s`);
  console.log("────────────────────────────────");
}

if (require.main === module) {
  runEnrichCompanyDomains().catch((err) => {
    console.error("❌ Unhandled error in enrich-company-domains:", err);
    process.exit(1);
  });
}

