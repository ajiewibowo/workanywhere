// scripts/check-db-schema.ts
//
// SCHEMA GUARD v3 — FINAL VERSION
// 100% MATCHES ACTUAL 'jobs' TABLE FROM SUPABASE
//
// What this script does:
// - Loads .env.local safely
// - Connects with service role key
// - Calls RPC get_jobs_columns() (must exist on Supabase)
// - Verifies actual columns against REQUIRED core columns
// - Prints missing columns clearly
// - Exits with code 0 (OK) or 1 (FAIL)
//

import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";

// -----------------------------------------
// 1. Load env from .env.local explicitly
// -----------------------------------------
dotenv.config({ path: ".env.local" });

// Prefer NEXT_PUBLIC_SUPABASE_URL → fallback to SUPABASE_URL
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;

// Prefer SUPABASE_SERVICE_ROLE_KEY → fallback to SUPABASE_SERVICE_KEY
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

// Debug print ONLY if missing
if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  console.error("❌ Missing Supabase env vars for schema guard.");
  console.error("Loaded ENV values:", {
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY
      ? "***present***"
      : undefined,
    SUPABASE_SERVICE_KEY: process.env.SUPABASE_SERVICE_KEY
      ? "***present***"
      : undefined,
  });
  process.exit(1);
}

// -----------------------------------------
// 2. Create Supabase client
// -----------------------------------------
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false },
});

// -----------------------------------------
// 3. FACT-BASED required columns for jobs table
//    (Based 100% on your actual database schema dump)
// -----------------------------------------
const requiredColumns = [
  "id",
  "title",
  "company",
  "location",
  "source",
  "source_url",
  "apply_url",
  "posted_at",
  "checksum",
  "created_at",
  "updated_at",
  "slug",
  "company_id",
  "source_job_id",
  "source_posted_at",
  "is_ats",
  "is_duplicate_of_ats",
  "ats_provider",
  "ashby_id",
  "ats_key",
  "is_closed",
  "closed_at",
];

// These fields exist in your DB but SHOULD NOT be required
// because different pipelines may omit them:
//   description, description_html, category, tags, company_slug,
//   company_logo, job_summary, job_perks, enriched_at, remote_type,
//   employment_type, salary, scraped_at, skills, categories
//
// We only guard REQUIRED core fields used by the system.

// -----------------------------------------
// 4. Main check() function
// -----------------------------------------
async function main() {
  console.log("🔍 Checking 'jobs' table schema against required columns...");

  // Using RPC get_jobs_columns() created earlier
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

  const missing = requiredColumns.filter(
    (col) => !existingColumns.includes(col)
  );

  if (missing.length > 0) {
    console.error(
      `❌ SCHEMA ERROR: Missing ${missing.length} required core column(s) in 'jobs' table:`
    );
    console.error("Missing:", missing.join(", "));
    console.error(
      "\nFix immediately to avoid ingestion/runtime errors.\n"
    );
    process.exit(1);
  }

  console.log(
    `✅ SCHEMA OK: All ${requiredColumns.length} required core columns exist in 'jobs' table.`
  );
  process.exit(0);
}

// -----------------------------------------
// Run schema guard
// -----------------------------------------
main().catch((err) => {
  console.error("❌ Unexpected error in schema guard:", err);
  process.exit(1);
});
