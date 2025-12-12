import { NextResponse } from "next/server";
import { fetchRoleMetrics } from "@/lib/programmatic/metrics/fetchRoleMetrics";
import { computeMarketSignals } from "@/lib/programmatic/metrics/marketSignals";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  const metrics = await fetchRoleMetrics(slug);

  const marketSignals = metrics
    ? computeMarketSignals({
        activeRoles: metrics.activeJobsCount ?? 0,
        jobsLast30d: metrics.jobsLast30Days ?? 0,
        trendLabel: metrics.trendLabel ?? undefined,
        dominantTech: metrics.dominantTech ?? undefined,
      })
    : null;

  console.log('[MARKET_SIGNALS_DEBUG]', slug, {
    metrics,
    marketSignals,
  });

  return NextResponse.json({
    slug,
    metrics,
    marketSignals,
    note: "This endpoint is for debugging Phase 33/34 Metrics Engine + Market Signals.",
  });
}
