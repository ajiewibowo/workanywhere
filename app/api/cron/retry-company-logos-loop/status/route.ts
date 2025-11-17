// app/api/cron/retry-company-logos-loop/status/route.ts
// Status endpoint for Logo AutoLoop Cron
// Returns current pending, ok, blocked, failed counts

import { createClient } from "@/lib/supabase/server-admin";
import { isAuthorized } from "../../_helpers";

export const runtime = "nodejs";

/**
 * Get status counts from database
 */
async function getStatusCounts(): Promise<{
  pending: number;
  ok: number;
  blocked: number;
  failed: number;
}> {
  const supabase = createClient();

  // Get pending count (null, pending, or failed status)
  const { count: pendingCount } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true })
    .not('domain', 'is', null)
    .neq('domain', '')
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

  return {
    pending: pendingCount || 0,
    ok: okCount || 0,
    blocked: blockedCount || 0,
    failed: failedCount || 0,
  };
}

export async function GET(request: Request) {
  // Auth check
  if (!isAuthorized(request)) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const statusCounts = await getStatusCounts();

    return new Response(
      JSON.stringify({
        pending: statusCounts.pending,
        ok: statusCounts.ok,
        blocked: statusCounts.blocked,
        failed: statusCounts.failed,
        lastRun: null, // Could be stored in DB if needed
        loopsCompleted: null, // Could be stored in DB if needed
      }),
      {
        status: 200,
        headers: { "content-type": "application/json" },
      }
    );
  } catch (error: any) {
    const errorMessage = error?.message || "Unknown error";

    console.error(`[autoloop-status] Error:`, error);

    return new Response(
      JSON.stringify({
        ok: false,
        error: errorMessage,
      }),
      {
        status: 500,
        headers: { "content-type": "application/json" },
      }
    );
  }
}

