import { createClient } from "@supabase/supabase-js";
import { isAuthorized } from "../_helpers";

export const runtime = "nodejs";

async function sendCleanupLogToDiscord(
  cronName: string,
  success: boolean,
  durationMs: number,
  cutoffDate: string,
  totalCandidates: number,
  deletedCount: number,
  error?: string
) {
  const webhookUrl = process.env.DISCORD_WEBHOOK_URL;
  if (!webhookUrl) {
    console.warn("[cron] DISCORD_WEBHOOK_URL not set, skipping Discord log");
    return;
  }

  try {
    const emoji = success ? (totalCandidates === 0 ? "✅" : "🧹") : "❌";
    const status = success ? "DONE" : "FAILED";
    
    const lines = [
      `${emoji} [${cronName}] ${status} in ${durationMs} ms`,
      `• Cutoff date: ${cutoffDate}`,
      `• Candidates found: ${totalCandidates}`,
      `• Deleted: ${deletedCount}`,
    ];

    if (error) {
      lines.push(`• Error: ${error}`);
    }

    const content = lines.join("\n");

    await fetch(webhookUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content }),
    });
  } catch (err) {
    console.error("[cron] Failed to send Discord log", err);
  }
}

async function cleanupOldJobs(): Promise<{
  cutoffDate: string;
  totalCandidates: number;
  deletedCount: number;
}> {
  // Get max age from env or default to 180 days
  const maxAgeDays = parseInt(
    process.env.CLEANUP_OLD_JOBS_MAX_AGE_DAYS || "180",
    10
  );
  const validMaxAgeDays = isNaN(maxAgeDays) || maxAgeDays <= 0 ? 180 : maxAgeDays;

  // Calculate cutoff date (180 days ago in UTC)
  const cutoffDate = new Date();
  cutoffDate.setUTCDate(cutoffDate.getUTCDate() - validMaxAgeDays);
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

export async function GET(req: Request) {
  if (!isAuthorized(req)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const startedAt = Date.now();
  console.log("[cron/cleanup-old-jobs] ▶ START");

  try {
    const result = await cleanupOldJobs();
    const durationMs = Date.now() - startedAt;

    console.log(
      `[cron/cleanup-old-jobs] ✅ DONE`,
      JSON.stringify({ ...result, durationMs })
    );

    await sendCleanupLogToDiscord(
      "cron/cleanup-old-jobs",
      true,
      durationMs,
      result.cutoffDate,
      result.totalCandidates,
      result.deletedCount
    );

    return new Response(
      JSON.stringify({
        ok: true,
        cutoffDate: result.cutoffDate,
        totalCandidates: result.totalCandidates,
        deletedCount: result.deletedCount,
        durationMs,
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }
    );
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const errorMessage = (err as Error).message || String(err);

    console.error(`[cron/cleanup-old-jobs] ❌ ERROR`, errorMessage);

    await sendCleanupLogToDiscord(
      "cron/cleanup-old-jobs",
      false,
      durationMs,
      "",
      0,
      0,
      errorMessage
    );

    return new Response(
      JSON.stringify({
        ok: false,
        error: errorMessage,
        durationMs,
      }),
      {
        status: 500,
        headers: { "Content-Type": "application/json" },
      }
    );
  }
}

