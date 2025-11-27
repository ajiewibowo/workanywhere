// Usage:
// 1. Set env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2. Place TheirStack JSON files in /data/theirstack/*.json
// 3. Run: npx tsx scripts/enrich-theirstack-companies.ts
//
// This script enriches companies table with TheirStack metadata
// WITHOUT overriding existing ATS-enriched fields that are correct.

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createServerAdminClient } from "@/lib/supabase/server-admin";
import fs from "fs";
import path from "path";

interface TheirStackCompany {
  slug?: string;
  name?: string;
  company_url?: string;
  company_linkedin_url?: string;
  company_industry?: string;
  company_employee_count?: string | number;
  company_founding_year?: string | number;
  company_description?: string;
  company_seo_description?: string;
  company_country?: string;
  company_city?: string;
}

interface EnrichmentStats {
  updated: number;
  skipped: number;
  notFound: number;
}

/**
 * Safely parse domain from URL
 */
function parseDomainFromUrl(url: string | null | undefined): string | null {
  if (!url || !url.trim()) return null;
  
  try {
    // Ensure URL has protocol
    const urlWithProtocol = url.startsWith("http://") || url.startsWith("https://") 
      ? url 
      : `https://${url}`;
    
    const urlObj = new URL(urlWithProtocol);
    const hostname = urlObj.hostname.replace(/^www\./, "");
    return hostname;
  } catch (error) {
    console.warn(`Failed to parse domain from URL: ${url}`, error);
    return null;
  }
}

/**
 * Check if a value is null or empty
 */
function isEmpty(value: string | number | null | undefined): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string") {
    return value.trim().length === 0;
  }
  return false;
}

/**
 * Normalize string for comparison
 */
function normalizeString(str: string | null | undefined): string {
  if (!str) return "";
  return str.toLowerCase().trim();
}

/**
 * Match company by slug, name, or domain
 */
async function findCompany(
  supabase: any,
  theirstack: TheirStackCompany
): Promise<{ id: string; slug: string; name: string } | null> {
  // Try to match by slug first (preferred)
  if (theirstack.slug) {
    const { data, error } = await supabase
      .from("companies")
      .select("id, slug, name")
      .eq("slug", theirstack.slug)
      .maybeSingle();
    
    if (!error && data) {
      return data;
    }
  }

  // Try to match by name
  if (theirstack.name) {
    const normalizedName = normalizeString(theirstack.name);
    const { data, error } = await supabase
      .from("companies")
      .select("id, slug, name")
      .ilike("name", theirstack.name)
      .maybeSingle();
    
    if (!error && data) {
      return data;
    }
  }

  // Try to match by domain extracted from company_url
  if (theirstack.company_url) {
    const domain = parseDomainFromUrl(theirstack.company_url);
    if (domain) {
      // Try matching by domain column first
      const { data: domainMatch, error: domainError } = await supabase
        .from("companies")
        .select("id, slug, name")
        .eq("domain", domain)
        .maybeSingle();
      
      if (!domainError && domainMatch) {
        return domainMatch;
      }

      // Fallback: try matching by website_url containing the domain
      const { data: urlMatch, error: urlError } = await supabase
        .from("companies")
        .select("id, slug, name")
        .ilike("website_url", `%${domain}%`)
        .maybeSingle();
      
      if (!urlError && urlMatch) {
        return urlMatch;
      }
    }
  }

  return null;
}

/**
 * Load all TheirStack JSON files
 */
function loadTheirStackData(): TheirStackCompany[] {
  const theirstackDir = path.join(process.cwd(), "data", "theirstack");
  
  // Check if directory exists
  if (!fs.existsSync(theirstackDir)) {
    console.warn(`⚠️  Directory ${theirstackDir} does not exist. Creating it...`);
    fs.mkdirSync(theirstackDir, { recursive: true });
    return [];
  }

  // Find all JSON files
  const jsonFiles = fs.readdirSync(theirstackDir).filter((f) => f.endsWith(".json"));
  
  if (jsonFiles.length === 0) {
    console.warn(`⚠️  No JSON files found in ${theirstackDir}`);
    return [];
  }

  const companies: TheirStackCompany[] = [];

  for (const file of jsonFiles) {
    const filePath = path.join(theirstackDir, file);
    try {
      const content = fs.readFileSync(filePath, "utf-8");
      const data = JSON.parse(content);
      
      // Handle both array and single object formats
      if (Array.isArray(data)) {
        companies.push(...data);
      } else {
        companies.push(data);
      }
    } catch (error) {
      console.error(`❌ Error reading ${file}:`, error instanceof Error ? error.message : error);
    }
  }

  return companies;
}

/**
 * Enrich a single company with TheirStack data
 */
async function enrichCompany(
  supabase: any,
  companyId: string,
  theirstack: TheirStackCompany
): Promise<"updated" | "skipped"> {
  // Fetch current company data
  const { data: company, error: fetchError } = await supabase
    .from("companies")
    .select("*")
    .eq("id", companyId)
    .single();

  if (fetchError || !company) {
    throw new Error(`Failed to fetch company ${companyId}: ${fetchError?.message}`);
  }

  // Build update object - only update fields that are NULL or empty
  const updates: Record<string, any> = {};

  // website_url
  if (isEmpty(company.website_url) && theirstack.company_url) {
    updates.website_url = theirstack.company_url.trim();
  }

  // linkedin_url
  if (isEmpty(company.linkedin_url) && theirstack.company_linkedin_url) {
    updates.linkedin_url = theirstack.company_linkedin_url.trim();
  }

  // industry
  if (isEmpty(company.industry) && theirstack.company_industry) {
    updates.industry = theirstack.company_industry.trim();
  }

  // employee_count → team_size (map TheirStack employee_count to team_size)
  if (isEmpty(company.team_size) && theirstack.company_employee_count) {
    const employeeCount = String(theirstack.company_employee_count).trim();
    if (employeeCount) {
      updates.team_size = employeeCount;
    }
  }

  // founding_year → founded_year
  if (!company.founded_year && theirstack.company_founding_year) {
    const year = typeof theirstack.company_founding_year === "number"
      ? theirstack.company_founding_year
      : parseInt(String(theirstack.company_founding_year), 10);
    
    if (!isNaN(year) && year > 1800 && year <= new Date().getFullYear()) {
      updates.founded_year = year;
    }
  }

  // company_description → description (only if description is empty)
  // Prefer company_description over company_seo_description
  if (isEmpty(company.description)) {
    if (theirstack.company_description) {
      const desc = theirstack.company_description.trim();
      if (desc.length > 0) {
        updates.description = desc;
      }
    } else if (theirstack.company_seo_description) {
      // Fallback to company_seo_description if company_description is not available
      const seoDesc = theirstack.company_seo_description.trim();
      if (seoDesc.length > 0) {
        updates.description = seoDesc;
      }
    }
  }

  // country and city - check if these columns exist, if not we'll skip them
  // For now, we'll try to update them if the columns exist
  if (theirstack.company_country && isEmpty(company.country)) {
    updates.country = theirstack.company_country.trim();
  }

  if (theirstack.company_city && isEmpty(company.city)) {
    updates.city = theirstack.company_city.trim();
  }

  // If no updates needed, skip
  if (Object.keys(updates).length === 0) {
    return "skipped";
  }

  // Update company
  const { error: updateError } = await supabase
    .from("companies")
    .update(updates)
    .eq("id", companyId);

  if (updateError) {
    // If error is about missing columns (country/city), log and continue
    if (updateError.message.includes("column") && updateError.message.includes("does not exist")) {
      console.warn(`⚠️  Skipping fields that don't exist in schema: ${updateError.message}`);
      // Retry without country/city
      const safeUpdates = { ...updates };
      delete safeUpdates.country;
      delete safeUpdates.city;
      
      if (Object.keys(safeUpdates).length > 0) {
        const { error: retryError } = await supabase
          .from("companies")
          .update(safeUpdates)
          .eq("id", companyId);
        
        if (retryError) {
          throw new Error(`Failed to update company ${companyId}: ${retryError.message}`);
        }
        return "updated";
      }
      return "skipped";
    }
    throw new Error(`Failed to update company ${companyId}: ${updateError.message}`);
  }

  return "updated";
}

/**
 * Main enrichment function
 */
export async function runEnrichTheirStackCompanies(): Promise<EnrichmentStats> {
  const startedAt = Date.now();

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client with service role key
  const supabase = createServerAdminClient();

  // Load TheirStack data
  console.log("📂 Loading TheirStack JSON files...");
  const theirstackCompanies = loadTheirStackData();

  if (theirstackCompanies.length === 0) {
    console.log("⚠️  No TheirStack companies found. Exiting.");
    return { updated: 0, skipped: 0, notFound: 0 };
  }

  console.log(`✅ Loaded ${theirstackCompanies.length} TheirStack company records\n`);

  // Process each company
  const stats: EnrichmentStats = {
    updated: 0,
    skipped: 0,
    notFound: 0,
  };

  for (let i = 0; i < theirstackCompanies.length; i++) {
    const theirstack = theirstackCompanies[i];
    const progress = `[${i + 1}/${theirstackCompanies.length}]`;

    // Find matching company
    const company = await findCompany(supabase, theirstack);

    if (!company) {
      console.log(`${progress} ❌ Not found: ${theirstack.slug || theirstack.name || "unknown"}`);
      stats.notFound++;
      continue;
    }

    try {
      const result = await enrichCompany(supabase, company.id, theirstack);
      
      if (result === "updated") {
        console.log(`${progress} ✅ Updated: ${company.name} (${company.slug})`);
        stats.updated++;
      } else {
        console.log(`${progress} ⏭️  Skipped: ${company.name} (${company.slug}) - already has data`);
        stats.skipped++;
      }
    } catch (error) {
      console.error(
        `${progress} ❌ Error processing ${company.name}:`,
        error instanceof Error ? error.message : error
      );
      // Continue with next company
    }
  }

  const durationMs = Date.now() - startedAt;

  // Print summary
  console.log("\n==============================================");
  console.log("📊 Enrichment Summary");
  console.log("==============================================");
  console.log(`✅ Updated: ${stats.updated}`);
  console.log(`⏭️  Skipped (already has data): ${stats.skipped}`);
  console.log(`❌ Not found: ${stats.notFound}`);
  console.log(`⏱️  Duration: ${durationMs}ms`);
  console.log("==============================================\n");

  return stats;
}

// Run if executed directly
if (require.main === module) {
  runEnrichTheirStackCompanies()
    .then(() => {
      console.log("✅ Enrichment complete!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("❌ Enrichment failed:", error);
      process.exit(1);
    });
}

