import { NextResponse } from "next/server";
import { fetchRoleMetrics } from "@/lib/programmatic/metrics/fetchRoleMetrics";

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;

  const metrics = await fetchRoleMetrics(slug);

  return NextResponse.json({
    slug,
    metrics,
    note: "This endpoint is for debugging Phase 33 Metrics Engine v2.",
  });
}
