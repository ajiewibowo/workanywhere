// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: npm run sync:greenhouse
//
// This script syncs jobs from Greenhouse ATS using the official Job Board API endpoint.
// It reads companies from the companies table where ats_provider = 'greenhouse' and ats_key is not null.
//
// NOTE: This script has been refactored to use the shared core in lib/ats/syncCore.ts
// It filters to only sync Greenhouse providers from the unified ATS pipeline.
//
// CLI Flags:
//   --dry, --dry-run         : Dry run mode (no database writes)
//   --limit-companies=N      : Limit to N companies

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { getSupabaseAdmin } from "../lib/supabase-client";
import { runAtsSyncCore } from "../lib/ats/syncCore";

// Parse CLI arguments
function parseCliArgs(): { dryRun: boolean; limitCompanies?: number } {
  const args = process.argv.slice(2);
  let dryRun = false;
  let limitCompanies: number | undefined = undefined;

  for (const arg of args) {
    if (arg === "--dry" || arg === "--dry-run") {
      dryRun = true;
    } else if (arg.startsWith("--limit-companies=")) {
      const value = arg.split("=")[1];
      const parsed = parseInt(value, 10);
      if (!isNaN(parsed) && parsed > 0) {
        limitCompanies = parsed;
      }
    }
  }

  return { dryRun, limitCompanies };
}

export async function runSyncGreenhouse(): Promise<void> {
  console.log("🚀 Starting Greenhouse ATS sync...\n");

  // Parse CLI arguments
  const { dryRun, limitCompanies } = parseCliArgs();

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
  const supabase = getSupabaseAdmin();

  // Run core sync logic with Greenhouse provider filter and CLI options
  const result = await runAtsSyncCore(supabase, {
    providers: ["greenhouse"],
    dryRun,
    limitCompanies,
  });

  // Summary (core already logs detailed summary, this is additional context)
  console.log("\n" + "=".repeat(50));
  console.log("✨ Greenhouse ATS Sync Complete!");
  console.log(`   ✅ Inserted: ${result.totalInserted}`);
  console.log(`   🔄 Updated: ${result.totalUpdated}`);
  console.log(`   ⏭️  Skipped: ${result.totalSkipped}`);
  if (result.totalErrors > 0) {
    console.log(`   ❌ Errors: ${result.totalErrors}`);
  }
  if (result.invalidGreenhouseConfigs > 0) {
    console.log(`   ⚠️  Invalid Greenhouse configs skipped: ${result.invalidGreenhouseConfigs}`);
  }
  console.log("=".repeat(50));
}

if (require.main === module) {
  runSyncGreenhouse()
    .then(() => {
      console.log("\n✅ sync-greenhouse.ts finished");
      process.exit(0);
    })
    .catch((err) => {
      console.error("\n❌ sync-greenhouse.ts failed:", err);
      process.exit(1);
    });
}
