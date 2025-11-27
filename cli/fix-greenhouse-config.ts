// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: pnpm tsx cli/fix-greenhouse-config.ts
//
// This script fixes Greenhouse ATS companies with invalid baseUrl by:
// - Scanning all ATS companies with ats_type='greenhouse' and invalid base_url
// - For companies WITH slug: generating candidate baseUrl using https://boards.greenhouse.io/${slug}
// - For companies WITHOUT slug: attempting to infer slug from existing base_url or job URLs
// - HTTP checking multiple URL patterns (root board and /jobs endpoint) to validate
// - Updating DB when valid (accepts 2xx/3xx status codes)
// - Logging failures for manual review
//
// Example log outputs:
//
// Case 1: Company has slug, fixing baseUrl only
// 🔍 Processing: Stripe (id=xxx, slug=stripe, baseUrl=null)
//   🔗 Candidate baseUrl: https://boards.greenhouse.io/stripe
//   ✅ HTTP check OK for https://api.greenhouse.io/v1/boards/stripe/jobs – status=200
//   ✅ [greenhouse] Fixed baseUrl for company=Stripe (id=xxx, slug=stripe) → https://boards.greenhouse.io/stripe
//
// Case 2: Company missing slug, inferred from existing base_url
// 🔍 Processing: Cloudflare (id=xxx, slug=null, baseUrl=https://api.greenhouse.io/v1/boards/cloudflare)
//   🔍 [greenhouse] Attempting to infer slug for company=Cloudflare...
//   ✅ [greenhouse] Inferred slug from existing base_url: cloudflare
//   🔗 Candidate baseUrl: https://boards.greenhouse.io/cloudflare
//   ✅ HTTP check OK for https://api.greenhouse.io/v1/boards/cloudflare/jobs – status=200
//   ✅ [greenhouse] Inferred slug and fixed baseUrl for company=Cloudflare (id=xxx) slug=cloudflare → https://boards.greenhouse.io/cloudflare
//
// Case 3: Company missing slug, inferred from job URLs
// 🔍 Processing: Figma (id=xxx, slug=null, baseUrl=null)
//   🔍 [greenhouse] Attempting to infer slug for company=Figma...
//   🔍 [greenhouse] Checking 5 Greenhouse job URLs...
//   ✅ [greenhouse] Inferred slug from job URL: figma (from https://boards.greenhouse.io/figma/jobs/123456)
//   🔗 Candidate baseUrl: https://boards.greenhouse.io/figma
//   ✅ HTTP check OK for https://api.greenhouse.io/v1/boards/figma/jobs – status=200
//   ✅ [greenhouse] Inferred slug and fixed baseUrl for company=Figma (id=xxx) slug=figma → https://boards.greenhouse.io/figma
//
// Case 4: Cannot infer slug
// 🔍 Processing: CircleCI (id=xxx, slug=null, baseUrl=null)
//   🔍 [greenhouse] Attempting to infer slug for company=CircleCI...
//   ⚠️ [greenhouse] Could not infer slug for company=CircleCI (id=xxx) – please fix manually

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";
import { extractGreenhouseSlug } from "../lib/ats/greenhouseClient";

interface AtsCompany {
  id: string;
  company_name: string;
  slug: string | null;
  ats_type: string;
  base_url: string | null;
}

interface Job {
  apply_url: string;
  source_url: string;
}

/**
 * Check if a baseUrl is invalid
 */
function isInvalidBaseUrl(baseUrl: string | null | undefined): boolean {
  if (!baseUrl) return true;
  const trimmed = baseUrl.trim();
  if (!trimmed) return true;
  // Must be http/https
  if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) return true;
  // Exclude obvious invalid URLs
  if (trimmed === "/jobs?content=true") return true;
  return false;
}

/**
 * HTTP check for Greenhouse board URL
 * Tries multiple URL patterns and accepts 2xx/3xx status codes
 */
async function checkGreenhouseUrl(baseUrl: string): Promise<boolean> {
  const urlsToTry = [
    baseUrl,                    // https://boards.greenhouse.io/figma
    `${baseUrl}/jobs`,          // https://boards.greenhouse.io/figma/jobs
  ];

  let lastStatus: number | null = null;

  for (const url of urlsToTry) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000); // 10s timeout

      const res = await fetch(url, {
        method: "GET",
        redirect: "follow",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; WorkAnywhere/1.0)",
        },
      });

      clearTimeout(timeout);
      lastStatus = res.status;

      // Accept 2xx or 3xx as valid
      if (res.status >= 200 && res.status < 400) {
        console.log(`  ✅ [greenhouse] HTTP check OK for ${url} – status=${res.status}`);
        return true;
      } else {
        console.log(`  ⚠️ [greenhouse] HTTP check non-OK for ${url} – status=${res.status}`);
      }
    } catch (err) {
      console.log(
        `  ⚠️ [greenhouse] HTTP check error for ${url}:`,
        err instanceof Error ? err.message : err
      );
    }
  }

  // All URLs failed
  console.warn(
    `  ❌ [greenhouse] All HTTP checks failed – lastStatus=${lastStatus}`
  );
  return false;
}

/**
 * Attempt to infer slug for a company from various sources
 */
async function inferSlugForCompany(
  company: AtsCompany,
  supabase: any
): Promise<string | null> {
  console.log(`  🔍 [greenhouse] Attempting to infer slug for company=${company.company_name}...`);

  // Strategy A: Try to extract from existing base_url
  if (company.base_url && company.base_url.includes("greenhouse.io")) {
    const slugFromBaseUrl = extractGreenhouseSlug(company.base_url);
    if (slugFromBaseUrl) {
      console.log(`  ✅ [greenhouse] Inferred slug from existing base_url: ${slugFromBaseUrl}`);
      return slugFromBaseUrl;
    }
  }

  // Strategy B: Look for Greenhouse job URLs in the jobs table
  try {
    const { data: jobs, error: jobsError } = await supabase
      .from("jobs")
      .select("apply_url, source_url")
      .ilike("company", company.company_name)
      .or("apply_url.ilike.%greenhouse.io%,source_url.ilike.%greenhouse.io%")
      .limit(10);

    if (jobsError) {
      console.warn(`  ⚠️ [greenhouse] Error querying jobs table: ${jobsError.message}`);
      return null;
    }

    if (jobs && jobs.length > 0) {
      console.log(`  🔍 [greenhouse] Checking ${jobs.length} Greenhouse job URLs...`);

      // Try to extract slug from each job URL
      const slugCounts = new Map<string, number>();

      for (const job of jobs as Job[]) {
        // Try both apply_url and source_url
        const urls = [job.apply_url, job.source_url].filter(Boolean);

        for (const url of urls) {
          if (url && url.includes("greenhouse.io")) {
            const slug = extractGreenhouseSlug(url);
            if (slug) {
              const count = slugCounts.get(slug) || 0;
              slugCounts.set(slug, count + 1);

              // Log the first occurrence
              if (count === 0) {
                console.log(`  🔍 [greenhouse] Found candidate slug: ${slug} (from ${url})`);
              }
            }
          }
        }
      }

      // Pick the most common slug (or the only one if there's just one)
      if (slugCounts.size > 0) {
        const entries = Array.from(slugCounts.entries());
        entries.sort((a, b) => b[1] - a[1]); // Sort by count descending
        const [mostCommonSlug, count] = entries[0];

        if (entries.length > 1) {
          console.log(`  ✅ [greenhouse] Inferred slug from job URLs: ${mostCommonSlug} (appeared ${count} times)`);
        } else {
          console.log(`  ✅ [greenhouse] Inferred slug from job URL: ${mostCommonSlug}`);
        }

        return mostCommonSlug;
      }
    }
  } catch (error) {
    console.warn(
      `  ⚠️ [greenhouse] Error during slug inference:`,
      error instanceof Error ? error.message : error
    );
  }

  return null;
}

async function main() {
  console.log("🔧 Starting Greenhouse config fixer (v2 - with slug inference)...\n");

  // Validate environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    const missing = [];
    if (!supabaseUrl) missing.push("NEXT_PUBLIC_SUPABASE_URL");
    if (!serviceKey) missing.push("SUPABASE_SERVICE_ROLE_KEY");
    throw new Error(`Missing required environment variables: ${missing.join(", ")}`);
  }

  // Initialize Supabase client
  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { persistSession: false },
  });

  // Fetch all Greenhouse ATS companies
  console.log("📋 Fetching Greenhouse ATS company configurations...");
  const { data: allGreenhouseCompanies, error: fetchError } = await supabase
    .from("ats_companies")
    .select("id, company_name, slug, ats_type, base_url")
    .eq("ats_type", "greenhouse");

  if (fetchError) {
    throw new Error(`Error fetching Greenhouse companies: ${fetchError.message}`);
  }

  if (!allGreenhouseCompanies || allGreenhouseCompanies.length === 0) {
    console.log("✅ No Greenhouse companies found. Exiting.");
    return;
  }

  // Filter to invalid baseUrl only
  const invalidCompanies = (allGreenhouseCompanies as AtsCompany[]).filter((c) =>
    isInvalidBaseUrl(c.base_url)
  );

  console.log(`📊 Found ${allGreenhouseCompanies.length} Greenhouse companies total`);
  console.log(`📊 Found ${invalidCompanies.length} companies with invalid baseUrl\n`);

  if (invalidCompanies.length === 0) {
    console.log("✅ All Greenhouse companies have valid baseUrl. Nothing to fix.");
    return;
  }

  // Statistics
  let totalCandidates = 0;
  let fixedCount = 0;
  let inferredSlugCount = 0;
  let noSlugCount = 0;
  let httpFailedCount = 0;

  // Process each invalid company
  for (const company of invalidCompanies) {
    totalCandidates++;

    console.log(
      `\n🔍 Processing: ${company.company_name} (id=${company.id}, slug=${company.slug}, baseUrl=${company.base_url})`
    );

    let slug = company.slug;
    let slugWasInferred = false;

    // If no slug, try to infer it
    if (!slug || slug.trim() === "") {
      const inferredSlug = await inferSlugForCompany(company, supabase);

      if (!inferredSlug) {
        console.warn(
          `  ⚠️ [greenhouse] Could not infer slug for company=${company.company_name} (id=${company.id}) – please fix manually`
        );
        noSlugCount++;
        continue;
      }

      slug = inferredSlug;
      slugWasInferred = true;
    }

    // Generate candidate baseUrl
    const candidateBaseUrl = `https://boards.greenhouse.io/${slug}`;

    console.log(`  🔗 Candidate baseUrl: ${candidateBaseUrl}`);
    console.log(`  🔍 Testing URLs...`);

    // HTTP check (will try multiple URL patterns)
    const isValid = await checkGreenhouseUrl(candidateBaseUrl);

    if (!isValid) {
      console.warn(
        `  ❌ [greenhouse] HTTP check failed for company=${company.company_name} (slug=${slug})`
      );
      httpFailedCount++;
      continue;
    }

    // Update DB
    console.log(`  ✅ HTTP check passed, updating DB...`);

    // Prepare update payload
    const updatePayload: any = {
      base_url: candidateBaseUrl,
      updated_at: new Date().toISOString(),
    };

    // If slug was inferred, also update the slug column
    if (slugWasInferred) {
      updatePayload.slug = slug;
    }

    const { error: updateError } = await supabase
      .from("ats_companies")
      .update(updatePayload)
      .eq("id", company.id);

    if (updateError) {
      console.error(
        `  ❌ Failed to update DB for company=${company.company_name} (id=${company.id}):`,
        updateError.message
      );
      httpFailedCount++; // Count as failed
      continue;
    }

    if (slugWasInferred) {
      console.log(
        `  ✅ [greenhouse] Inferred slug and fixed baseUrl for company=${company.company_name} (id=${company.id}) slug=${slug} → ${candidateBaseUrl}`
      );
      inferredSlugCount++;
    } else {
      console.log(
        `  ✅ [greenhouse] Fixed baseUrl for company=${company.company_name} (id=${company.id}, slug=${slug}) → ${candidateBaseUrl}`
      );
      fixedCount++;
    }

    // Rate limiting
    await new Promise((resolve) => setTimeout(resolve, 500));
  }

  // Summary
  console.log("\n" + "=".repeat(50));
  console.log("✅ fix-greenhouse-config summary");
  console.log(`   Total candidates: ${totalCandidates}`);
  console.log(`   Fixed baseUrl (had slug): ${fixedCount}`);
  console.log(`   Inferred slug + fixed baseUrl: ${inferredSlugCount}`);
  console.log(`   Still missing slug: ${noSlugCount}`);
  console.log(`   Failed HTTP check: ${httpFailedCount}`);
  console.log("=".repeat(50));
}

main().catch((err) => {
  console.error("❌ fix-greenhouse-config failed:", err);
  process.exit(1);
});
