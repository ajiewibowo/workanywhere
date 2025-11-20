// scripts/check-db-schema.ts
//
// FINAL VERSION — 100% Compatible with Supabase
// Uses RPC get_jobs_columns() instead of information_schema or exec_sql()
// Clean, stable, and safe.
//
// Required columns for the jobs table:
// - id
// - slug
// - title
// - company_id
// - company_name
// - company_domain
// - ats_provider
// - ashby_id
// - ats_key
//

import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

// ---- Load ENV ----
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("❌ Missing Supabase env vars. Check .env.local.");
  process.exit(1);
}

// ---- Supabase client ----
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

// ---- Columns we expect to exist ----
const requiredColumns = [
  "id",
  "slug",
  "title",
  "company_id",
  "company_name",
  "company_domain",
  "ats_provider",
  "ashby_id",
  "ats_key",
];

// ---- Main Function ----
async function main() {
  console.log("🔍 Checking Supabase jobs schema...");

  // Use RPC function: get_jobs_columns()
  const { data, error } = await supabase.rpc("get_jobs_columns");

  if (error) {
    console.error("❌ ERROR: Failed to query schema information");
    console.error("Details:", error.message || error);
    process.exit(1);
  }

  const existingColumns =
    (data as { column_name: string }[] | null | undefined)?.map(
      (c) => c.column_name
    ) || [];

  // Compare required vs existing
  const missing = requiredColumns.filter(
    (col) => !existingColumns.includes(col)
  );

  if (missing.length > 0) {
    console.error(
      `❌ SCHEMA ERROR: Missing ${missing.length} required column(s) in 'jobs' table:`
    );
    console.error("Missing:", missing.join(", "));
    process.exit(1);
  }

  console.log(
    `✅ SCHEMA OK: All required columns present in 'jobs' table. Verified ${requiredColumns.length} required columns.`
  );
  process.exit(0);
}

// Run it
main().catch((err) => {
  console.error("❌ Unexpected error running schema guard:", err);
  process.exit(1);
});
