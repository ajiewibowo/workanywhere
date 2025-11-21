// scripts/check-db-schema.ts
//
// SCHEMA GUARD v4 — with Discord alert
// 100% MATCHES ACTUAL 'jobs' TABLE FROM SUPABASE
//
// - Load .env.local
// - Connect with service role key
// - Call RPC get_jobs_columns()
// - Check required columns
// - On error/missing: log + send Discord alert + exit 1
// - On success: print OK + exit 0
//

import dotenv from "dotenv";
import { createClient } from "@supabase/supabase-js";
import os from "os";

// Explicitly load .env.local
dotenv.config({ path: ".env.local" });

// Prefer NEXT_PUBLIC_SUPABASE_URL → fallback to SUPABASE_URL
const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;

// Prefer SUPABASE_SERVICE_ROLE_KEY → fallback to SUPABASE_SERVICE_KEY
const SUPABASE_SERVICE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;

// Discord webhook for schema errors
// Prioritas: DISCORD_SCHEMA_WEBHOOK_URL → fallback ke DISCORD_WEBHOOK_URL
const DISCORD_WEBHOOK_URL =
  process.env.DISCORD_SCHEMA_WEBHOOK_URL || process.env.DISCORD_WEBHOOK_URL;

// --- Helper: send alert to Discord (best-effort) ---
async function sendDiscordAlert(message: string) {
  if (!DISCORD_WEBHOOK_URL) return;

  try {
    await fetch(DISCORD_WEBHOOK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: message }),
    });
  } catch (err) {
    console.error("⚠️ Failed to send Discord alert:", err);
  }
}

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY) {
  const msg = "❌ Missing Supabase env vars for schema guard.";
  console.error(msg);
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

  // Kirim Discord alert juga
  sendDiscordAlert(
    [
      "🚨 SCHEMA ERROR (jobs): missing Supabase env vars",
      `Host: \`${os.hostname()}\``,
      `ENV: \`${process.env.NODE_ENV || "unknown"}\``,
    ].join("\n")
  ).finally(() => process.exit(1));
}

// Supabase client (already validated above)
const supabase = createClient(SUPABASE_URL!, SUPABASE_SERVICE_KEY!, {
  auth: { persistSession: false },
});

// FACT-BASED required columns (dari schema nyata yang lu kirim)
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

async function main() {
  console.log("🔍 Checking 'jobs' table schema against required columns...");

  const { data, error } = await supabase.rpc("get_jobs_columns");

  if (error) {
    console.error("❌ ERROR: Failed to query schema information");
    console.error("Details:", error.message || error);

    await sendDiscordAlert(
      [
        "🚨 SCHEMA ERROR (jobs): failed to query schema via `get_jobs_columns()`",
        `Host: \`${os.hostname()}\``,
        `ENV: \`${process.env.NODE_ENV || "unknown"}\``,
        `Details: \`${error.message || String(error)}\``,
      ].join("\n")
    );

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

    await sendDiscordAlert(
      [
        "🚨 SCHEMA ERROR (jobs): missing required column(s)",
        `Host: \`${os.hostname()}\``,
        `ENV: \`${process.env.NODE_ENV || "unknown"}\``,
        `Missing: \`${missing.join(", ")}\``,
      ].join("\n")
    );

    process.exit(1);
  }

  console.log(
    `✅ SCHEMA OK: All ${requiredColumns.length} required core columns exist in 'jobs' table.`
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("❌ Unexpected error in schema guard:", err);
  sendDiscordAlert(
    [
      "🚨 SCHEMA ERROR (jobs): unexpected error in schema guard",
      `Host: \`${os.hostname()}\``,
      `ENV: \`${process.env.NODE_ENV || "unknown"}\``,
      `Error: \`${String(err)}\``,
    ].join("\n")
  ).finally(() => process.exit(1));
});
