// scripts/cleanup-old-jobs.ts
// CLI script untuk cleanup old jobs (older than 180 days by default)
// Usage: tsx scripts/cleanup-old-jobs.ts [--maxAgeDays=180]

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

import { createClient } from "@supabase/supabase-js";
import { sendCronDiscordLog } from "@/lib/discord/cronLog";

function parseArgs(): {
  maxAgeDays: number;
} {
  const args = process.argv.slice(2);
  let maxAgeDays = 180;

  for (const arg of args) {
    if (arg.startsWith("--maxAgeDays=")) {
      const value = parseInt(arg.split("=")[1], 10);
      if (!isNaN(value) && value > 0) {
        maxAgeDays = value;
      }
    }
  }

  return { maxAgeDays };
}

async function cleanupOldJobs(maxAgeDays: number): Promise<{
  cutoffDate: string;
  totalCandidates: number;
  deletedCount: number;
}> {
  // Calculate cutoff date (maxAgeDays ago in UTC)
  const cutoffDate = new Date();
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - maxAgeDays);
  cutoffDate.setUTCHours(0, 0, 0, 0);
  const cutoffDateISO = cutoffDate.toISOString();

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

  // Find old jobs (with safety limit of 2000 per run)
  const { data: candidates, error: selectError } = await supabase
    .from("jobs")
    .select("id, slug, posted_at")
    .lt("posted_at", cutoffDateISO)
    .not("posted_at", "is", null)
    .limit(2000);

  if (selectError) {
    throw new Error(`Failed to query old jobs: ${selectError.message}`);
  }

  const totalCandidates = candidates?.length || 0;

  if (totalCandidates === 0) {
    return {
      cutoffDate: cutoffDateISO,
      totalCandidates: 0,
      deletedCount: 0,
    };
  }

  // Extract IDs for deletion
  const idsToDelete = candidates!.map((job) => job.id);

  // Hard delete all candidates
  const { error: deleteError } = await supabase
    .from("jobs")
    .delete()
    .in("id", idsToDelete);

  if (deleteError) {
    throw new Error(`Failed to delete old jobs: ${deleteError.message}`);
  }

  return {
    cutoffDate: cutoffDateISO,
    totalCandidates,
    deletedCount: idsToDelete.length,
  };
}

async function main() {
  const jobName = "cleanup-old-jobs";
  const startedAt = Date.now();

  const { maxAgeDays } = parseArgs();

  console.log(`[${jobName}] Starting cleanup old jobs...`);
  console.log(`[${jobName}] Max age: ${maxAgeDays} days`);

  try {
    const result = await cleanupOldJobs(maxAgeDays);
    const durationMs = Date.now() - startedAt;

    console.log(`\n[${jobName}] ──────────────────────────────────────`);
    console.log(`[${jobName}] ✅ Summary:`);
    console.log(`[${jobName}]   Cutoff date: ${result.cutoffDate}`);
    console.log(`[${jobName}]   Candidates found: ${result.totalCandidates}`);
    console.log(`[${jobName}]   Deleted: ${result.deletedCount}`);
    console.log(`[${jobName}]   Retained: ${result.totalCandidates - result.deletedCount}`);
    console.log(`[${jobName}]   Duration: ${durationMs}ms (${(durationMs / 1000).toFixed(1)}s)`);
    console.log(`[${jobName}] ──────────────────────────────────────`);

    // Send Discord log using sendCronDiscordLog helper
    await sendCronDiscordLog({
      job: jobName,
      status: "success",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
        cutoffDate: result.cutoffDate,
        candidates: result.totalCandidates,
        deleted: result.deletedCount,
        retained: result.totalCandidates - result.deletedCount,
      },
    });

    console.log(`[${jobName}] ✅ All steps completed successfully`);
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    console.error(`[${jobName}] ❌ Error:`, error);

    // Send error to Discord
    await sendCronDiscordLog({
      job: jobName,
      status: "error",
      stats: {
        duration: `${(durationMs / 1000).toFixed(1)}s`,
      },
      note: error?.message || "Unknown error",
    });

    process.exit(1);
  }
}

main().catch((err) => {
  console.error("[cleanup-old-jobs] ❌ Unhandled error:", err);
  process.exit(1);
});

