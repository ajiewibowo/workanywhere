// app/api/cron/retry-company-logos-loop/route.ts
// Logo AutoLoop Cron: Auto-loop until pending = 0 with parallel workers
// - Auto-loops until pending count reaches 0
// - Uses parallel workers for batch processing
// - Sends Discord notifications for each loop
// - Stops automatically when: pending=0, stuck (no drop), max loops, or max duration

import { createClient } from "@/lib/supabase/server-admin";
import { isAuthorized } from "../_helpers";
import { sendDiscordMessage } from "@/lib/discord";
import { processCompanyLogoBatch } from "@/lib/logos/processCompanyLogoBatch";

export const runtime = "nodejs";

// Configuration
const LOOP_BATCH_SIZE = 50;        // per worker
const LOOP_WORKERS = 4;            // parallel workers
const LOOP_MAX = 40;               // max loops
const LOOP_MIN_DROP = 3;           // kalau 3 loop berturut-turut pending tidak turun -> stop
const LOOP_SLEEP_MS = 1200;        // jeda per loop
const LOOP_MAX_DURATION = 1000 * 60 * 8;  // safety 8 menit

type LoopSummary = {
  loopIndex: number;
  processed: number;
  updated: number;
  remotiveOk: number;
  googleOk: number;
  fallback: number;
  blocked: number;
  failed: number;
  skipped: number;
  pendingBefore: number;
  pendingAfter: number;
  drop: number;
};

/**
 * Get pending count from database
 */
async function getPendingCount(): Promise<number> {
  const supabase = createClient();
  
  const { count, error } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .or('logo_status.is.null,logo_status.eq.pending,logo_status.eq.failed');

  if (error) {
    console.error('[autoloop] Failed to get pending count:', error.message);
    return 0;
  }

  return count || 0;
}

/**
 * Get status counts from database
 */
async function getStatusCounts(): Promise<{
  pending: number;
  ok: number;
  blocked: number;
  failed: number;
  noDomain: number;
  generated: number;
}> {
  const supabase = createClient();

  // Get pending count (including null for backward compatibility)
  const { count: pendingCount } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .or('logo_status.is.null,logo_status.eq.pending,logo_status.eq.failed');

  // Get ok count
  const { count: okCount } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .eq('logo_status', 'ok');

  // Get blocked count
  const { count: blockedCount } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .eq('logo_status', 'blocked');

  // Get failed count
  const { count: failedCount } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .eq('logo_status', 'failed');

  // Get no-domain count
  const { count: noDomainCount } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .eq('logo_status', 'no-domain');

  // Get generated count (logo_source = 'generated')
  const { count: generatedCount } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .eq('logo_source', 'generated');

  return {
    pending: pendingCount || 0,
    ok: okCount || 0,
    blocked: blockedCount || 0,
    failed: failedCount || 0,
    noDomain: noDomainCount || 0,
    generated: generatedCount || 0,
  };
}

/**
 * Sleep for specified milliseconds
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Send Discord notification for loop start
 */
async function sendStartNotification(): Promise<void> {
  const message = [
    '🖼️ Logo AutoLoop — START',
    `Workers: ${LOOP_WORKERS}`,
    `Batch per worker: ${LOOP_BATCH_SIZE}`,
    `Max loops: ${LOOP_MAX}`,
  ].join('\n');

  await sendDiscordMessage(message);
}

/**
 * Send Discord notification for each loop
 */
async function sendLoopNotification(summary: LoopSummary): Promise<void> {
  const message = [
    `🔁 Logo AutoLoop — Loop #${summary.loopIndex}`,
    `pending: ${summary.pendingBefore} → ${summary.pendingAfter} (drop: ${summary.drop})`,
    `processed: ${summary.processed}`,
    `ok:`,
    `  - remotive: ${summary.remotiveOk}`,
    `  - google: ${summary.googleOk}`,
    `  - generated (fallback): ${summary.fallback}`,
    `blocked: ${summary.blocked}`,
    `failed: ${summary.failed}`,
    `skipped: ${summary.skipped}`,
  ].join('\n');

  await sendDiscordMessage(message);
}

/**
 * Send Discord notification for completion
 */
async function sendDoneNotification(
  totalLoops: number,
  finalPending: number,
  statusCounts: { ok: number; pending: number; blocked: number; failed: number; noDomain: number; generated: number },
  totalProcessed: number,
  totalRemotiveOk: number,
  totalGoogleOk: number,
  totalFallbackGenerated: number
): Promise<void> {
  const message = [
    '✅ Logo AutoLoop DONE',
    '',
    'Status counts:',
    `- ok: ${statusCounts.ok}`,
    `- blocked: ${statusCounts.blocked}`,
    `- no-domain: ${statusCounts.noDomain}`,
    `- failed: ${statusCounts.failed}`,
    `- pending: ${statusCounts.pending}`,
    '',
    'This run:',
    `- total processed: ${totalProcessed}`,
    `- total fallback-generated (SVG): ${totalFallbackGenerated}`,
    `- total remotive: ${totalRemotiveOk}`,
    `- total google: ${totalGoogleOk}`,
  ].join('\n');

  await sendDiscordMessage(message);
}

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  const startedAt = Date.now();
  const route = "/api/cron/retry-company-logos-loop";

  console.log(`[autoloop] Starting Logo AutoLoop Cron`);
  
  // Send start notification
  await sendStartNotification();

  try {
    const totalProgress: LoopSummary[] = [];
    let previousPending = await getPendingCount();
    let noDropCount = 0; // Track consecutive loops with no drop

    // Main loop
    for (let loopIndex = 1; loopIndex <= LOOP_MAX; loopIndex++) {
      // Check max duration
      const elapsed = Date.now() - startedAt;
      if (elapsed > LOOP_MAX_DURATION) {
        console.log(`[autoloop] Stopping: max duration reached (${elapsed}ms)`);
        break;
      }

      // Check if pending is 0
      if (previousPending === 0) {
        console.log(`[autoloop] Stopping: pending = 0`);
        break;
      }

      const pendingBefore = previousPending;
      console.log(`[autoloop] Loop ${loopIndex}: starting with ${pendingBefore} pending`);

      // Spawn parallel workers
      const workerPromises = Array.from({ length: LOOP_WORKERS }, (_, i) =>
        processCompanyLogoBatch(LOOP_BATCH_SIZE, i + 1)
      );

      const workerResults = await Promise.all(workerPromises);

      // Combine results from all workers
      const combined = workerResults.reduce(
        (acc, result) => ({
          processed: acc.processed + result.processed,
          updated: acc.updated + result.updated,
          remotiveOk: acc.remotiveOk + result.remotiveOk,
          googleOk: acc.googleOk + result.googleOk,
          fallback: acc.fallback + result.fallback,
          blocked: acc.blocked + result.blocked,
          failed: acc.failed + result.failed,
          skipped: acc.skipped + result.skipped,
        }),
        {
          processed: 0,
          updated: 0,
          remotiveOk: 0,
          googleOk: 0,
          fallback: 0,
          blocked: 0,
          failed: 0,
          skipped: 0,
        }
      );

      // Get new pending count
      const pendingAfter = await getPendingCount();
      const drop = pendingBefore - pendingAfter;

      // Create loop summary
      const summary: LoopSummary = {
        loopIndex,
        processed: combined.processed,
        updated: combined.updated,
        remotiveOk: combined.remotiveOk,
        googleOk: combined.googleOk,
        fallback: combined.fallback,
        blocked: combined.blocked,
        failed: combined.failed,
        skipped: combined.skipped,
        pendingBefore,
        pendingAfter,
        drop,
      };

      totalProgress.push(summary);

      // Log loop summary
      console.log(
        `[autoloop] Loop ${loopIndex}: total updated: ${combined.updated}, pending: ${pendingAfter}, drop: ${drop}`
      );

      // Send Discord notification for this loop
      await sendLoopNotification(summary);

      // Check exit conditions
      if (pendingAfter === 0) {
        console.log(`[autoloop] Stopping: pending reached 0`);
        break;
      }

      // Check if pending dropped
      if (drop > 0) {
        noDropCount = 0; // Reset counter if we made progress
      } else {
        noDropCount++;
        if (noDropCount >= LOOP_MIN_DROP) {
          console.log(`[autoloop] Stopping: pending not dropping (${noDropCount} loops)`);
          break;
        }
      }

      // Update previous pending for next iteration
      previousPending = pendingAfter;

      // Sleep before next loop (except on last iteration)
      if (loopIndex < LOOP_MAX) {
        await sleep(LOOP_SLEEP_MS);
      }
    }

    // Get final status counts
    const finalStatusCounts = await getStatusCounts();

    // Calculate totals across all loops
    const totalProcessed = totalProgress.reduce((sum, s) => sum + s.processed, 0);
    const totalRemotiveOk = totalProgress.reduce((sum, s) => sum + s.remotiveOk, 0);
    const totalGoogleOk = totalProgress.reduce((sum, s) => sum + s.googleOk, 0);
    const totalFallbackGenerated = totalProgress.reduce((sum, s) => sum + s.fallback, 0);

    // Send completion notification
    await sendDoneNotification(
      totalProgress.length,
      finalStatusCounts.pending,
      finalStatusCounts,
      totalProcessed,
      totalRemotiveOk,
      totalGoogleOk,
      totalFallbackGenerated
    );

    const durationMs = Date.now() - startedAt;

    return new Response(
      JSON.stringify({
        ok: true,
        totalLoops: totalProgress.length,
        finalPending: finalStatusCounts.pending,
        statusCounts: finalStatusCounts,
        totals: {
          processed: totalProcessed,
          remotiveOk: totalRemotiveOk,
          googleOk: totalGoogleOk,
          fallbackGenerated: totalFallbackGenerated,
        },
        durationMs,
        loops: totalProgress,
      }),
      {
        status: 200,
        headers: { "content-type": "application/json" },
      }
    );
  } catch (error: any) {
    const durationMs = Date.now() - startedAt;
    const errorMessage = error?.message || "Unknown error";

    console.error(`[autoloop] Error:`, error);

    await sendDiscordMessage(
      `🖼️ Logo AutoLoop — ERROR\nError: ${errorMessage}\nDuration: ${durationMs}ms`
    );

    return new Response(
      JSON.stringify({
        ok: false,
        error: errorMessage,
        durationMs,
      }),
      {
        status: 500,
        headers: { "content-type": "application/json" },
      }
    );
  }
}

