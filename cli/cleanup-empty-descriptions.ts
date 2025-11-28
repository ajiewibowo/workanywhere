// Usage:
// 1) Ensure env: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY
// 2) Run: pnpm tsx cli/cleanup-empty-descriptions.ts [--dry-run] [--delete]
//
// This script scans for jobs with empty or too short descriptions (< 30 chars)
// and provides options to review or delete them.
//
// Flags:
// --dry-run: Only display jobs, don't delete (default)
// --delete: Actually delete the jobs from database
//
// ============================================================================

import * as dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
import { createClient } from "@supabase/supabase-js";

const MIN_DESCRIPTION_LENGTH = 30;

interface JobRow {
  id: string;
  title: string;
  company: string | null;
  source: string;
  description: string | null;
  created_at: string;
}

/**
 * Parse CLI arguments
 */
function parseArgs(): { dryRun: boolean; shouldDelete: boolean } {
  const args = process.argv.slice(2);
  const dryRun = !args.includes("--delete");
  const shouldDelete = args.includes("--delete");

  return { dryRun, shouldDelete };
}

async function main() {
  const { dryRun, shouldDelete } = parseArgs();

  console.log("🧹 Starting cleanup for jobs with empty descriptions...\n");

  if (dryRun) {
    console.log("🔍 DRY RUN MODE: No jobs will be deleted. Use --delete to actually remove jobs.\n");
  } else {
    console.log("⚠️  DELETE MODE: Jobs will be permanently removed from database!\n");
  }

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

  console.log(`📋 Fetching jobs with description < ${MIN_DESCRIPTION_LENGTH} chars...`);

  // Fetch all jobs to check description length
  // We need to fetch description to check actual length, not just NULL
  const { data: jobs, error } = await supabase
    .from("jobs")
    .select("id, title, company, source, description, created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Error fetching jobs: ${error.message}`);
  }

  if (!jobs || jobs.length === 0) {
    console.log("✅ No jobs found in database.");
    return;
  }

  console.log(`📊 Total jobs in database: ${jobs.length.toLocaleString()}`);

  // Filter jobs with empty or too short descriptions
  const emptyDescriptionJobs = jobs.filter((job: JobRow) => {
    const desc = (job.description || "").trim();
    return !desc || desc.length < MIN_DESCRIPTION_LENGTH;
  });

  if (emptyDescriptionJobs.length === 0) {
    console.log(`✅ No jobs found with description < ${MIN_DESCRIPTION_LENGTH} chars. All clean!`);
    return;
  }

  console.log(`\n⚠️  Found ${emptyDescriptionJobs.length} jobs with empty or too short descriptions:\n`);

  // Group by source for summary
  const bySource: Record<string, number> = {};
  emptyDescriptionJobs.forEach((job: JobRow) => {
    const source = job.source || "unknown";
    bySource[source] = (bySource[source] || 0) + 1;
  });

  console.log("📊 Breakdown by source:");
  Object.entries(bySource)
    .sort(([, a], [, b]) => b - a)
    .forEach(([source, count]) => {
      console.log(`   - ${source}: ${count}`);
    });

  // Show sample of jobs
  console.log(`\n📋 Sample of jobs to be ${shouldDelete ? "DELETED" : "reviewed"} (first 20):\n`);
  emptyDescriptionJobs.slice(0, 20).forEach((job: JobRow, index) => {
    const descLength = (job.description || "").trim().length;
    const date = new Date(job.created_at).toISOString().split("T")[0];
    console.log(
      `   ${index + 1}. [${job.source}] ${job.title} @ ${job.company || "Unknown"} (${descLength} chars) - ${date}`
    );
  });

  if (emptyDescriptionJobs.length > 20) {
    console.log(`   ... and ${emptyDescriptionJobs.length - 20} more`);
  }

  if (dryRun) {
    console.log("\n" + "=".repeat(60));
    console.log("🔍 DRY RUN COMPLETE");
    console.log(`   Found ${emptyDescriptionJobs.length} jobs with empty/short descriptions`);
    console.log(`   To delete these jobs, run: pnpm tsx cli/cleanup-empty-descriptions.ts --delete`);
    console.log("=".repeat(60));
    return;
  }

  // Delete mode
  console.log("\n" + "=".repeat(60));
  console.log("⚠️  DELETE MODE - Starting deletion...");
  console.log("=".repeat(60));

  const jobIds = emptyDescriptionJobs.map((job: JobRow) => job.id);
  const BATCH_SIZE = 100;
  let totalDeleted = 0;

  for (let i = 0; i < jobIds.length; i += BATCH_SIZE) {
    const batch = jobIds.slice(i, i + BATCH_SIZE);
    console.log(`\n🗑️  Deleting batch ${Math.floor(i / BATCH_SIZE) + 1} (${batch.length} jobs)...`);

    const { error: deleteError } = await supabase.from("jobs").delete().in("id", batch);

    if (deleteError) {
      console.error(`   ❌ Error deleting batch:`, deleteError.message);
      continue;
    }

    totalDeleted += batch.length;
    console.log(`   ✅ Deleted ${batch.length} jobs (Total: ${totalDeleted}/${jobIds.length})`);

    // Small delay to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 200));
  }

  console.log("\n" + "=".repeat(60));
  console.log("✅ CLEANUP COMPLETE");
  console.log(`   Total jobs deleted: ${totalDeleted}`);
  console.log(`   Breakdown by source:`);
  Object.entries(bySource)
    .sort(([, a], [, b]) => b - a)
    .forEach(([source, count]) => {
      console.log(`      - ${source}: ${count}`);
    });
  console.log("=".repeat(60));
}

main()
  .then(() => {
    console.log("\n✅ cleanup-empty-descriptions.ts finished");
    process.exit(0);
  })
  .catch((err) => {
    console.error("\n❌ cleanup-empty-descriptions.ts failed:", err);
    process.exit(1);
  });
