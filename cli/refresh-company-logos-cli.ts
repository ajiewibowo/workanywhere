// scripts/refresh-company-logos-cli.ts
// CLI script untuk auto-fix company logos (VPS cron)
// Usage: tsx scripts/refresh-company-logos-cli.ts [--limit=200]
//
// Logo Pipeline Priority: Google favicon → DuckDuckGo → Generated SVG
// Target companies:
// - logo_url IS NULL
// - logo_source IN ('generated', 'remotive') AND logo_status = 'ok'
// - logo_status IN ('failed', 'blocked', 'no-domain')

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@/lib/supabase/server-admin";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";
import { fetchLogoForDomain } from "@/lib/logos/fetchLogoForDomain";
import { buildFallbackDataUrl } from "@/lib/logos/fallbackSvg";
import { parseHost } from "@/lib/utils/domain";
import { isManualLogo } from "@/lib/media/logo";

const LOG_PREFIX = "[logo-autofix]";
const DEFAULT_LIMIT = 200;

type Company = {
  id: string;
  name: string;
  domain: string | null;
  website_url: string | null;
  careers_url: string | null;
  logo_url: string | null;
  logo_source: string | null;
  logo_status: string | null;
  ats_provider: string | null;
};

type ProcessResult = {
  companyId: string;
  companyName: string;
  success: boolean;
  action: "updated" | "no-domain" | "failed";
  logoUrl?: string | null;
  logoSource?: string | null;
  domain?: string | null;
  error?: string;
};

/**
 * Check if company has any URL hint (domain, website_url, or careers_url)
 */
function hasAnyUrlHint(company: Company): boolean {
  return Boolean(
    company.domain ||
    company.website_url ||
    company.careers_url
  );
}

/**
 * Parse CLI arguments
 */
function parseArgs(): { limit: number } {
  const args = process.argv.slice(2);
  let limit = DEFAULT_LIMIT;

  for (const arg of args) {
    if (arg.startsWith("--limit=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value > 0 && value <= 500) {
        limit = value;
      }
    }
  }

  return { limit };
}

/**
 * Derive domain from company URLs
 */
function deriveDomain(company: Company): string | null {
  // If domain exists, validate it
  if (company.domain) {
    const parsed = parseHost(company.domain);
    if (parsed) return parsed;
  }

  // Try website_url
  if (company.website_url) {
    try {
      const url = new URL(company.website_url);
      const hostname = url.hostname.replace(/^www\./, "");
      const parsed = parseHost(hostname);
      if (parsed) return parsed;
    } catch {
      // Invalid URL, continue
    }
  }

  // Try careers_url
  if (company.careers_url) {
    try {
      const url = new URL(company.careers_url);
      const hostname = url.hostname.replace(/^www\./, "");
      const parsed = parseHost(hostname);
      if (parsed) return parsed;
    } catch {
      // Invalid URL, continue
    }
  }

  return null;
}

/**
 * Process a single company logo
 */
async function processCompany(
  company: Company,
  supabase: ReturnType<typeof createClient>
): Promise<ProcessResult> {
  const result: ProcessResult = {
    companyId: company.id,
    companyName: company.name,
    success: false,
    action: "failed",
  };

  try {
    // Step 1: Derive/validate domain
    let domain = deriveDomain(company);
    const domainChanged = domain && domain !== company.domain;

    // Update domain if we derived a new one
    if (domainChanged) {
      try {
        const { error: updateError } = await supabase
          .from("companies")
          .update({ domain })
          .eq("id", company.id);

        if (updateError) {
          console.warn(`${LOG_PREFIX} Failed to update domain for ${company.name}:`, updateError.message);
        }
      } catch (err) {
        console.warn(`${LOG_PREFIX} Error updating domain for ${company.name}:`, err);
      }
    }

    // Step 2: If no domain, mark as no-domain
    if (!domain) {
      const checkedAt = new Date().toISOString();
      const { error: updateError } = await supabase
        .from("companies")
        .update({
          logo_status: "no-domain",
          logo_checked_at: checkedAt,
          updated_at: checkedAt,
        })
        .eq("id", company.id);

      if (updateError) {
        result.error = `Failed to update: ${updateError.message}`;
        return result;
      }

      result.action = "no-domain";
      result.success = true;
      return result;
    }

    result.domain = domain;

    // CRITICAL: Never overwrite manual logos (Supabase Storage or any non-fallback URL)
    if (isManualLogo(company.logo_url)) {
      result.action = "failed";
      result.error = "skip(manual-logo): company has manual logo (protected)";
      return result;
    }

    // Step 3: Fetch logo with priority: Google → DuckDuckGo → Generated SVG
    const logoResult = await fetchLogoForDomain(domain, company.logo_url);

    if (logoResult.ok && logoResult.url && logoResult.provider) {
      // Success: got logo from provider
      const checkedAt = new Date().toISOString();
      
      // Map provider to database logo_source
      let logoSource: string;
      if (logoResult.provider === "google") {
        logoSource = "google";
      } else if (logoResult.provider === "duckduckgo") {
        logoSource = "duckduckgo";
      } else if (logoResult.provider === "remotive") {
        logoSource = "remotive";
      } else {
        logoSource = "generated";
      }

      const { error: updateError } = await supabase
        .from("companies")
        .update({
          logo_url: logoResult.url,
          logo_source: logoSource,
          logo_status: "ok",
          logo_checked_at: checkedAt,
          updated_at: checkedAt,
        })
        .eq("id", company.id);

      if (updateError) {
        result.error = `Failed to update: ${updateError.message}`;
        return result;
      }

      result.success = true;
      result.action = "updated";
      result.logoUrl = logoResult.url;
      result.logoSource = logoSource;
      return result;
    }

    // Step 4: If all providers failed, try generated SVG fallback
    // Note: Manual logo check already done above, safe to generate fallback here
    if (logoResult.status === "failed" && company.name) {
      const fallbackDataUrl = buildFallbackDataUrl(company.name, domain);
      const checkedAt = new Date().toISOString();

      const { error: updateError } = await supabase
        .from("companies")
        .update({
          logo_url: fallbackDataUrl,
          logo_source: "generated",
          logo_status: "ok",
          logo_checked_at: checkedAt,
          updated_at: checkedAt,
        })
        .eq("id", company.id);

      if (updateError) {
        result.error = `Failed to update: ${updateError.message}`;
        return result;
      }

      result.success = true;
      result.action = "updated";
      result.logoUrl = fallbackDataUrl;
      result.logoSource = "generated";
      return result;
    }

    // Step 5: If blocked or other status, mark as failed
    const checkedAt = new Date().toISOString();
    const { error: updateError } = await supabase
      .from("companies")
      .update({
        logo_status: logoResult.status || "failed",
        logo_checked_at: checkedAt,
        updated_at: checkedAt,
      })
      .eq("id", company.id);

    if (updateError) {
      result.error = `Failed to update: ${updateError.message}`;
      return result;
    }

    result.action = "failed";
    result.success = true; // Update succeeded, even though logo fetch failed
    return result;
  } catch (error) {
    result.error = error instanceof Error ? error.message : String(error);
    return result;
  }
}

/**
 * Fetch target companies that need logo fixes
 */
async function fetchTargetCompanies(
  supabase: ReturnType<typeof createClient>,
  limit: number
): Promise<Company[]> {
  // Query 1: Companies with no logo_url (non-ATS only)
  const { data: noLogo, error: err1 } = await supabase
    .from("companies")
    .select("id, name, domain, website_url, careers_url, logo_url, logo_source, logo_status, ats_provider")
    .is("logo_url", null)
    .or("ats_provider.is.null,ats_provider.eq.")
    .order("created_at", { ascending: true })
    .limit(limit);

  if (err1) {
    console.error(`${LOG_PREFIX} Error fetching no-logo companies:`, err1);
  }

  // Query 2: Companies with fallback logos (generated/remotive) that are ok (non-ATS only)
  const { data: fallbackLogos, error: err2 } = await supabase
    .from("companies")
    .select("id, name, domain, website_url, careers_url, logo_url, logo_source, logo_status, ats_provider")
    .in("logo_source", ["generated", "remotive"])
    .eq("logo_status", "ok")
    .or("ats_provider.is.null,ats_provider.eq.")
    .order("created_at", { ascending: true })
    .limit(limit);

  if (err2) {
    console.error(`${LOG_PREFIX} Error fetching fallback-logo companies:`, err2);
  }

  // Query 3: Companies with failed/blocked/no-domain status (non-ATS only)
  const { data: failedLogos, error: err3 } = await supabase
    .from("companies")
    .select("id, name, domain, website_url, careers_url, logo_url, logo_source, logo_status, ats_provider")
    .in("logo_status", ["failed", "blocked", "no-domain"])
    .or("ats_provider.is.null,ats_provider.eq.")
    .order("created_at", { ascending: true })
    .limit(limit);

  if (err3) {
    console.error(`${LOG_PREFIX} Error fetching failed-logo companies:`, err3);
  }

  // Combine and deduplicate by id
  const allCompanies = [
    ...(noLogo || []),
    ...(fallbackLogos || []),
    ...(failedLogos || []),
  ];

  const uniqueCompanies = new Map<string, Company>();
  for (const company of allCompanies) {
    // Skip ATS companies (filter in JS as backup)
    if (company.ats_provider && company.ats_provider.trim() !== "") {
      continue;
    }

    // Skip companies that already have perfect logos
    if (
      company.logo_status === "ok" &&
      company.logo_source === "google" &&
      company.logo_url
    ) {
      continue;
    }

    if (!uniqueCompanies.has(company.id)) {
      uniqueCompanies.set(company.id, company as Company);
    }
  }

  return Array.from(uniqueCompanies.values()).slice(0, limit);
}

async function main() {
  const { limit } = parseArgs();
  const startedAt = Date.now();

  console.log(`${LOG_PREFIX} Starting auto-fix company logos...`);
  console.log(`${LOG_PREFIX} Limit: ${limit}`);

  try {
    // Initialize Supabase client
    const supabase = createClient();

    // Fetch target companies
    console.log(`${LOG_PREFIX} Fetching target companies...`);
    const companies = await fetchTargetCompanies(supabase, limit);
    
    // Filter out companies with no-domain status that have no URL hints at all
    const filteredCompanies = companies.filter((c) => {
      // Skip totally hopeless no-domain (tidak punya domain/website hint sama sekali)
      if (c.logo_status === "no-domain" && !hasAnyUrlHint(c)) {
        return false;
      }
      return true;
    });
    
    console.log(`${LOG_PREFIX} Found ${filteredCompanies.length} companies to process`);

    if (filteredCompanies.length === 0) {
      console.log(`${LOG_PREFIX} No companies to process. Exiting.`);
      return;
    }

    // Process companies sequentially
    const results: ProcessResult[] = [];
    let updated = 0;
    let noDomain = 0;
    let failed = 0;

    for (const company of filteredCompanies) {
      const result = await processCompany(company, supabase);

      results.push(result);

      // Log progress
      if (result.action === "updated" && result.logoUrl) {
        const provider = result.logoSource || "unknown";
        const domainDisplay = result.domain || "no-domain";
        console.log(
          `${LOG_PREFIX} OK (${provider}) – ${company.name} (${domainDisplay}) -> ${result.logoUrl.substring(0, 60)}...`
        );
        updated++;
      } else if (result.action === "no-domain") {
        console.log(`${LOG_PREFIX} NO-DOMAIN – ${company.name} (no website)`);
        noDomain++;
      } else if (result.action === "failed") {
        const domainDisplay = result.domain || "no-domain";
        console.log(`${LOG_PREFIX} FAILED – ${company.name} (domain: ${domainDisplay})`);
        if (result.error) {
          console.log(`${LOG_PREFIX}   Error: ${result.error}`);
        }
        failed++;
      }

      // Small delay to avoid overwhelming APIs
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    // Summary
    const summary = {
      processed: filteredCompanies.length,
      updated,
      noDomain,
      failed,
    };

    console.log(`${LOG_PREFIX} Summary:`, JSON.stringify(summary));

    // Send Discord notification
    try {
      const durationMs = Date.now() - startedAt;
      const durationSeconds = (durationMs / 1000).toFixed(1);

      // Get sample of updated companies (max 5)
      const updatedSamples = results
        .filter((r) => r.action === "updated")
        .slice(0, 5)
        .map((r) => r.companyName);

      await sendCronDiscordLog({
        job: "🖼️ Logo Auto-Fixer",
        status: failed === 0 ? "success" : "warning",
        stats: {
          ...summary,
          duration: `${durationSeconds}s`,
          samples: updatedSamples.length > 0 ? updatedSamples.join(", ") : "none",
        },
      });
    } catch (err) {
      console.warn(`${LOG_PREFIX} Failed to send Discord log:`, err);
    }

    console.log(`${LOG_PREFIX} ✅ Completed in ${((Date.now() - startedAt) / 1000).toFixed(1)}s`);
  } catch (error) {
    const durationMs = Date.now() - startedAt;
    console.error(`${LOG_PREFIX} ❌ Error:`, error);

    // Send error to Discord
    try {
      await sendCronDiscordLog({
        job: "🖼️ Logo Auto-Fixer",
        status: "error",
        stats: {
          duration: `${(durationMs / 1000).toFixed(1)}s`,
        },
        note: error instanceof Error ? error.message : String(error),
      });
    } catch (err) {
      console.warn(`${LOG_PREFIX} Failed to send Discord error log:`, err);
    }

    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`${LOG_PREFIX} ❌ Unhandled error:`, err);
  process.exit(1);
});

