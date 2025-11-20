// scripts/check-db-schema.ts
// DB schema guard for the jobs table
// Usage: tsx scripts/check-db-schema.ts or npm run check:schema

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";

// Define required columns for the jobs table
const REQUIRED_COLUMNS = [
  "id",
  "slug",
  "title",
  "company_id",
  "company_name",
  "company_domain",
  "ats_provider",
  "ashby_id",
  "ats_key",
] as const;

async function checkDbSchema(): Promise<void> {
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    console.error(
      "ERROR: Missing Supabase env vars. Please check SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local"
    );
    process.exit(1);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Query information_schema to get actual columns in the jobs table
  const { data: columns, error } = await supabase
    .from("information_schema.columns")
    .select("column_name")
    .eq("table_schema", "public")
    .eq("table_name", "jobs");

  if (error) {
    console.error("ERROR: Failed to query schema information");
    console.error(`Details: ${error.message}`);
    process.exit(1);
  }

  if (!columns || columns.length === 0) {
    console.error("ERROR: Could not find 'jobs' table in public schema");
    process.exit(1);
  }

  // Extract column names from the result
  const existingColumns = new Set(
    columns.map((col: { column_name: string }) => col.column_name)
  );

  // Check for missing required columns
  const missingColumns: string[] = [];
  for (const requiredColumn of REQUIRED_COLUMNS) {
    if (!existingColumns.has(requiredColumn)) {
      missingColumns.push(requiredColumn);
    }
  }

  // Report results
  if (missingColumns.length > 0) {
    console.error("❌ SCHEMA ERROR: Missing required columns in 'jobs' table");
    console.error("Missing columns:");
    missingColumns.forEach((col) => {
      console.error(`  - ${col}`);
    });
    console.error(
      `\nFound ${existingColumns.size} columns, expected at least ${REQUIRED_COLUMNS.length} required columns.`
    );
    process.exit(1);
  }

  console.log("✅ SCHEMA OK: All required columns present in 'jobs' table");
  console.log(
    `Verified ${REQUIRED_COLUMNS.length} required columns out of ${existingColumns.size} total columns.`
  );
  process.exit(0);
}

// Run the check
checkDbSchema().catch((err) => {
  console.error("ERROR: Unexpected error during schema check");
  console.error(err);
  process.exit(1);
});
