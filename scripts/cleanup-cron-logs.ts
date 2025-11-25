// scripts/cleanup-cron-logs.ts
// CLI script untuk cleanup cron_logs older than 60 days
// Usage: pnpm tsx scripts/cleanup-cron-logs.ts

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";

async function main() {
  const jobName = "cleanup-cron-logs";
  const DAYS = 60;

  console.log(`[${jobName}] Starting cleanup cron logs...`);

  // Initialize Supabase service-role client
  const supabaseUrl =
    process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      `Missing Supabase env vars: ${!supabaseUrl ? "SUPABASE_URL" : ""} ${!serviceRoleKey ? "SUPABASE_SERVICE_ROLE_KEY" : ""}`.trim()
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });

  // Calculate cutoff date (60 days ago)
  const cutoff = new Date(Date.now() - DAYS * 24 * 60 * 60 * 1000).toISOString();

  console.log(`[${jobName}] Deleting rows older than ${cutoff}`);

  // Delete old cron_logs
  const { error } = await supabase
    .from("cron_logs")
    .delete()
    .lt("created_at", cutoff);

  if (error) {
    console.error(`[${jobName}] Cleanup failed:`, error);
    process.exit(1);
  }

  console.log(`[${jobName}] Cleanup completed successfully`);
}

main().catch((err) => {
  console.error("[cleanup-cron-logs] Unhandled error:", err);
  process.exit(1);
});
