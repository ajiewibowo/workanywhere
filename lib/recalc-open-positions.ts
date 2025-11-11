import type { SupabaseClient } from "@supabase/supabase-js";

type JobRow = {
  company_id: string | null;
};

const BATCH_SIZE = 1000;

export async function recalcOpenPositions(
  supabase: SupabaseClient
): Promise<{ updated: number; failed: number; totalJobs: number; companyCount: number }> {
  console.log("⏳ Recalculating open_positions_count from jobs → companies...\n");

  // 1) Fetch jobs in batches
  console.log("📋 Fetching jobs with company_id in batches...");

  const allJobs: JobRow[] = [];
  let from = 0;

  while (true) {
    const { data, error } = await supabase
      .from("jobs")
      .select("company_id")
      .not("company_id", "is", null)
      .range(from, from + BATCH_SIZE - 1);

    if (error) {
      console.error("❌ Error fetching jobs batch:", error.message);
      throw new Error(`Error fetching jobs batch: ${error.message}`);
    }

    if (!data || data.length === 0) {
      break;
    }

    allJobs.push(...data);

    if (data.length < BATCH_SIZE) {
      break;
    }

    from += BATCH_SIZE;
  }

  console.log(`📊 Jobs with company_id found: ${allJobs.length}`);

  if (allJobs.length === 0) {
    console.log("\n📋 Resetting all company counts to 0...");

    const { error: resetError } = await supabase
      .from("companies")
      .update({ open_positions_count: 0 })
      .not("id", "is", null);

    if (resetError) {
      console.error("❌ Error resetting counts:", resetError.message);
      throw new Error(`Error resetting counts: ${resetError.message}`);
    }

    console.log("✅ All companies reset to 0");
    console.log("✨ Done recalculating open_positions_count.");

    return { updated: 0, failed: 0, totalJobs: 0, companyCount: 0 };
  }

  // 2) Count per company_id
  console.log("\n📋 Counting jobs per company...");
  const jobCountsMap = new Map<string, number>();

  for (const job of allJobs) {
    if (!job.company_id) continue;
    const currentCount = jobCountsMap.get(job.company_id) ?? 0;
    jobCountsMap.set(job.company_id, currentCount + 1);
  }

  console.log(`📊 Companies with at least one job: ${jobCountsMap.size}`);

  // 3) Reset all to 0
  console.log("\n📋 Resetting all company counts to 0...");

  const { error: resetError } = await supabase
    .from("companies")
    .update({ open_positions_count: 0 })
    .not("id", "is", null);

  if (resetError) {
    console.error("❌ Error resetting counts:", resetError.message);
    throw new Error(`Error resetting counts: ${resetError.message}`);
  }

  console.log("✅ All companies reset to 0");

  // 4) Update per company
  console.log("\n📋 Updating companies with job counts...");

  let updatedCount = 0;
  let errorCount = 0;

  for (const [companyId, count] of jobCountsMap.entries()) {
    const { error: updateError } = await supabase
      .from("companies")
      .update({ open_positions_count: count })
      .eq("id", companyId);

    if (updateError) {
      errorCount++;
      console.warn(
        `⚠️ Failed updating company ${companyId}: ${updateError.message}`
      );
    } else {
      updatedCount++;
    }
  }

  console.log("\n✨ Done recalculating open_positions_count.");
  console.log(`   ✅ Updated: ${updatedCount}`);
  console.log(`   ❌ Failed: ${errorCount}`);

  return {
    updated: updatedCount,
    failed: errorCount,
    totalJobs: allJobs.length,
    companyCount: jobCountsMap.size,
  };
}

