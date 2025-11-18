// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run ats:validate-ashby
//
// This script validates Ashby companies from ats_companies table by:
// - Generating candidate keys from company name and domain
// - Testing each candidate against Ashby API
// - Updating health_status, is_active, base_url, and ashby_n_jobs accordingly

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { getSupabaseAdmin } from "../lib/supabase-client";
import {
  buildAshbyKeyCandidates,
  testAshbyKey,
  type AshbyTestResult,
} from "./test-ashby-keys";

// Constants
const BATCH_SIZE = Number(process.env.ASHBY_VALIDATE_BATCH_SIZE ?? "20");
const SLEEP_BETWEEN_KEYS_MS = 500;
const SLEEP_BETWEEN_COMPANIES_MS = 500;

// Types
interface AtsCompanyCandidate {
  id: string;
  company_name: string;
  company_domain: string | null;
  company_url: string | null;
}

interface ValidationSummary {
  total: number;
  ok: number;
  error: number;
}

// Helper: sleep function
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  console.log("[Ashby:Validate] Starting Ashby company validation...\n");

  // Initialize Supabase admin client
  const supabase = getSupabaseAdmin();

  // Query batch from ats_companies
  const { data: companies, error: fetchError } = await supabase
    .from("ats_companies")
    .select("id, company_name, company_domain, company_url")
    .eq("ats_type", "ashby")
    .eq("is_legacy_overlap", false)
    .eq("health_status", "pending")
    .order("company_name", { ascending: true })
    .limit(BATCH_SIZE);

  if (fetchError) {
    throw new Error(`Error fetching companies: ${fetchError.message}`);
  }

  if (!companies || companies.length === 0) {
    console.log(
      "[Ashby:Validate] No pending Ashby companies to validate. Exiting."
    );
    process.exit(0);
  }

  console.log(
    `[Ashby:Validate] Found ${companies.length} company(ies) to validate\n`
  );

  const summary: ValidationSummary = {
    total: companies.length,
    ok: 0,
    error: 0,
  };

  // Process each company sequentially
  for (const company of companies as AtsCompanyCandidate[]) {
    try {
      const candidates = buildAshbyKeyCandidates({
        company_name: company.company_name,
        company_domain: company.company_domain,
      });

      let success: { key: string; jobs: number; url: string } | null = null;
      let lastError: string | null = null;

      // Test each candidate key
      for (const key of candidates) {
        const result = await testAshbyKey(company.company_name, key);
        if (result.ok) {
          success = {
            key: result.key,
            jobs: result.jobs,
            url: result.url,
          };
          break;
        } else {
          lastError =
            result.error ?? `Failed with status ${result.statusCode ?? "unknown"}`;
          await sleep(SLEEP_BETWEEN_KEYS_MS);
        }
      }

      // Update database based on result
      if (success) {
        const { error: updateError } = await supabase
          .from("ats_companies")
          .update({
            health_status: "ok",
            is_active: true,
            base_url: success.url,
            ashby_n_jobs: success.jobs,
            last_health_check_at: new Date().toISOString(),
            last_health_check_error: null,
          })
          .eq("id", company.id);

        if (updateError) {
          console.error(
            `[Ashby:ERROR] Failed to update ${company.company_name}: ${updateError.message}`
          );
          summary.error++;
        } else {
          console.log(
            `[Ashby:OK] ${company.company_name} → key="${success.key}" jobs=${success.jobs}`
          );
          summary.ok++;
        }
      } else {
        const errorMessage =
          lastError ?? "No valid Ashby key found from candidates";
        const { error: updateError } = await supabase
          .from("ats_companies")
          .update({
            health_status: "error",
            is_active: false,
            last_health_check_at: new Date().toISOString(),
            last_health_check_error: errorMessage,
          })
          .eq("id", company.id);

        if (updateError) {
          console.error(
            `[Ashby:ERROR] Failed to update ${company.company_name}: ${updateError.message}`
          );
        } else {
          console.warn(
            `[Ashby:ERROR] ${company.company_name} → ${errorMessage}`
          );
          summary.error++;
        }
      }
    } catch (err) {
      // Safety net: catch any unexpected errors
      const message = err instanceof Error ? err.message : String(err);
      console.error(`[Ashby:EXCEPTION] ${company.company_name} → ${message}`);

      const { error: updateError } = await supabase
        .from("ats_companies")
        .update({
          health_status: "error",
          is_active: false,
          last_health_check_at: new Date().toISOString(),
          last_health_check_error: message,
        })
        .eq("id", company.id);

      if (updateError) {
        console.error(
          `[Ashby:ERROR] Failed to update ${company.company_name}: ${updateError.message}`
        );
      }

      summary.error++;
    }

    // Sleep between companies to respect rate limits
    await sleep(SLEEP_BETWEEN_COMPANIES_MS);
  }

  // Summary
  console.log("\n==================================================");
  console.log("✨ Ashby Validation Complete!");
  console.log(`   📊 Total: ${summary.total}`);
  console.log(`   ✅ OK: ${summary.ok}`);
  console.log(`   ❌ Error: ${summary.error}`);
  console.log("==================================================");
}

main().catch((err) => {
  console.error(
    "Fatal error in validate-ashby-from-ats-companies:",
    err
  );
  process.exit(1);
});

